import prisma from '../utils/prisma';

interface IdentifyRequest {
  email?: string;
  phoneNumber?: string;
}

interface ContactResponse {
  contact: {
    primaryContatctId: number;
    emails: string[];
    phoneNumbers: string[];
    secondaryContactIds: number[];
  };
}

export async function identifyContact(
  request: IdentifyRequest
): Promise<ContactResponse> {
  const { email, phoneNumber } = request;

  // Find all contacts that match either email or phoneNumber
  const matchingContacts = await prisma.contact.findMany({
    where: {
      OR: [
        email ? { email } : {},
        phoneNumber ? { phoneNumber } : {},
      ].filter((condition) => Object.keys(condition).length > 0),
      deletedAt: null,
    },
    orderBy: {
      createdAt: 'asc',
    },
  });

  // If no matching contacts exist, create a new primary contact
  if (matchingContacts.length === 0) {
    const newContact = await prisma.contact.create({
      data: {
        email,
        phoneNumber,
        linkPrecedence: 'primary',
      },
    });

    return {
      contact: {
        primaryContatctId: newContact.id,
        emails: newContact.email ? [newContact.email] : [],
        phoneNumbers: newContact.phoneNumber ? [newContact.phoneNumber] : [],
        secondaryContactIds: [],
      },
    };
  }

  // Get all primary contact IDs from the matching contacts
  const primaryContactIds = new Set<number>();

  for (const contact of matchingContacts) {
    if (contact.linkPrecedence === 'primary') {
      primaryContactIds.add(contact.id);
    } else if (contact.linkedId !== null) {
      primaryContactIds.add(contact.linkedId);
    }
  }

  // If we have multiple primary contacts, we need to merge them
  let primaryContactId: number;

  if (primaryContactIds.size > 1) {
    // Get all primary contacts to find the oldest one
    const primaryContacts = await prisma.contact.findMany({
      where: {
        id: { in: Array.from(primaryContactIds) },
        deletedAt: null,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // The oldest primary contact remains primary
    primaryContactId = primaryContacts[0]!.id;

    // Convert all other primary contacts to secondary
    const contactsToUpdate = primaryContacts.slice(1);

    for (const contact of contactsToUpdate) {
      await prisma.contact.update({
        where: { id: contact.id },
        data: {
          linkedId: primaryContactId,
          linkPrecedence: 'secondary',
        },
      });

      // Also update any contacts that were linked to this former primary
      await prisma.contact.updateMany({
        where: {
          linkedId: contact.id,
          deletedAt: null,
        },
        data: {
          linkedId: primaryContactId,
        },
      });
    }
  } else {
    primaryContactId = Array.from(primaryContactIds)[0]!;
  }

  // Check if we need to create a new secondary contact
  const exactMatch = matchingContacts.some(
    (contact) =>
      contact.email === email && contact.phoneNumber === phoneNumber
  );

  const hasNewInfo = matchingContacts.some((contact) => {
    const emailMatch = email ? contact.email === email : true;
    const phoneMatch = phoneNumber ? contact.phoneNumber === phoneNumber : true;
    return emailMatch && phoneMatch;
  });

  // Create a new secondary contact if this is new information
  if (!exactMatch && (email || phoneNumber)) {
    // Check if either email or phoneNumber is new
    const emailExists = matchingContacts.some(
      (contact) => contact.email === email
    );
    const phoneExists = matchingContacts.some(
      (contact) => contact.phoneNumber === phoneNumber
    );

    // Only create new contact if at least one field is new
    if (
      (email && !emailExists) ||
      (phoneNumber && !phoneExists) ||
      (email && phoneNumber && (!emailExists || !phoneExists))
    ) {
      await prisma.contact.create({
        data: {
          email,
          phoneNumber,
          linkedId: primaryContactId,
          linkPrecedence: 'secondary',
        },
      });
    }
  }

  // Fetch all contacts in this cluster (primary + all secondaries)
  const allContactsInCluster = await prisma.contact.findMany({
    where: {
      OR: [
        { id: primaryContactId },
        { linkedId: primaryContactId },
      ],
      deletedAt: null,
    },
    orderBy: {
      createdAt: 'asc',
    },
  });

  // Build the response
  const emails: string[] = [];
  const phoneNumbers: string[] = [];
  const secondaryContactIds: number[] = [];

  const emailSet = new Set<string>();
  const phoneSet = new Set<string>();

  for (const contact of allContactsInCluster) {
    if (contact.email && !emailSet.has(contact.email)) {
      emails.push(contact.email);
      emailSet.add(contact.email);
    }
    if (contact.phoneNumber && !phoneSet.has(contact.phoneNumber)) {
      phoneNumbers.push(contact.phoneNumber);
      phoneSet.add(contact.phoneNumber);
    }
    if (contact.id !== primaryContactId) {
      secondaryContactIds.push(contact.id);
    }
  }

  return {
    contact: {
      primaryContatctId: primaryContactId,
      emails,
      phoneNumbers,
      secondaryContactIds,
    },
  };
}
