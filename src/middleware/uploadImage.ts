import multer from "multer";
import { randomUUID } from "node:crypto";
import {HttpError} from "../utils/httpError.ts";

const allowedMimeTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
];

export const UPLOAD_DIR = "uploads/";

export const MAX_FILE_SIZE = 1024 * 1024 * 5;

const upload = multer({
    storage: multer.diskStorage({
        destination: UPLOAD_DIR,
        filename: (req, file, callback) => {
            const filename = `${randomUUID()}_${file.originalname}`;
            callback(null, filename);
        }
    }),
    limits: {
        fileSize: MAX_FILE_SIZE
    },
    fileFilter: (req, file, callback)=> {
        if(!allowedMimeTypes.includes(file.mimetype)) {
            return callback(new HttpError(400, "Allow only .jpg, .jpeg, .png and .webp types"))
        }

        callback(null, true);
    }
});

export const uploadImage = [upload.single("image")];