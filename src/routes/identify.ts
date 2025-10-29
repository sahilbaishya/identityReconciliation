import { Router, Request, Response } from 'express';
import { identifyContact } from '../services/contactService';

const router = Router();

router.post('/identify', async (req: Request, res: Response) => {
  try {
    const { email, phoneNumber } = req.body;

    // Validate that at least one of email or phoneNumber is provided
    if (!email && !phoneNumber) {
      return res.status(400).json({
        error: 'At least one of email or phoneNumber must be provided',
      });
    }

    const result = await identifyContact({ email, phoneNumber });

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error in /identify endpoint:', error);
    return res.status(500).json({
      error: 'Internal server error',
    });
  }
});

export default router;
