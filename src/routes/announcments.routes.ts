import { Router } from "express";
import {
    createAnnouncementSchema,
    announcementIdSchema,
    querySchema,
    updateAnnouncementSchema
} from "../validators/announcments.validator.ts";
import {
    createAnnouncement,
    deleteAnnouncement,
    getAnnouncementById,
    getAnnouncements, updateAnnouncement
} from "../controllers/announcements.controller.ts";
import {validateQuery} from "../middleware/validateQuery.ts";
import {authenticate} from "../middleware/authenticate.ts";
import {validateBody} from "../middleware/validateBody.ts";
import {validateParams} from "../middleware/validateParams.ts";
import {uploadImage} from "../middleware/uploadImage.ts";

const announceRouter = Router();

announceRouter.get("/", validateQuery(querySchema), getAnnouncements);
announceRouter.get("/:id", validateParams(announcementIdSchema), getAnnouncementById);
announceRouter.post("/", authenticate, uploadImage, validateBody(createAnnouncementSchema), createAnnouncement);
announceRouter.patch("/:id", authenticate, validateParams(announcementIdSchema), uploadImage, validateBody(updateAnnouncementSchema), updateAnnouncement);
announceRouter.delete("/:id", authenticate, validateParams(announcementIdSchema), deleteAnnouncement
);

export default announceRouter;