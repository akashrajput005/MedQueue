import { Router, Request, Response } from 'express';
import { Show } from '../models/show';

const router = Router();

// Get all shows
router.get('/', async (req: Request, res: Response) => {
  try {
    const shows = await Show.find({});
    res.send(shows);
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error fetching shows' });
  }
});

// Get single show
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const show = await Show.findById(req.params.id);
    if (!show) {
      return res.status(404).send({ message: 'Show not found' });
    }
    res.send(show);
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: 'Error fetching show' });
  }
});

export { router as showRouter };
