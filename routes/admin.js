
const express = require("express");
const router = express.Router();

const Admin = require("../models/Admin");
const Gallery = require("../models/Gallery"); 
const Notice = require("../models/Notice");


const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const uploadDir = path.join(
    __dirname, "../public/uploads/gallery"
);

fs.mkdirSync(uploadDir, { recursive: true });

// Admin authentication middleware
function isAdmin(req, res, next) {
    if (!req.session.adminId) {
        return res.redirect("/admin/login");
    }
    next();
}

// Image upload configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueName =
            Date.now() + "-" +
            Math.round(Math.random() * 1E9) +
            path.extname(file.originalname).toLowerCase();

        cb(null, uniqueName);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, PNG and WEBP images allowed"));
        }
    }
});

// Login page
router.get("/login", (req, res) => {
    if (req.session.adminId) {
        return res.redirect("/admin/dashboard");
    }
    res.render("admin/login");
});

// Login submission
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const admin = await Admin.findOne({ email });

        if (!admin) {
            return res.status(401).render("admin/login", {
                error: "Invalid email or password"
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            admin.password
        );

        if (!validPassword) {
            return res.status(401).render("admin/login", {
                error: "Invalid email or password"
            });
        }

        req.session.adminId = admin._id.toString();

        res.redirect("/admin/dashboard");

    } catch (error) {
        console.log(error);
        res.status(500).send("Login failed");
    }
});

// Logout
router.post("/logout", isAdmin, (req, res) => {
    req.session.destroy(() => {
        res.redirect("/admin/login");
    });
});

// Dashboard
router.get("/dashboard", isAdmin, async (req, res) => {
    const images = await Gallery.find().sort({ createdAt: -1 });

    res.render("admin/dashboard", { images });
});

// Add image page
router.get("/gallery/new", isAdmin, (req, res) => {
    res.render("admin/addGallery");
});

// Save image
router.post(
    "/gallery",
    isAdmin,
    upload.single("image"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).send("Please select an image");
            }

            await Gallery.create({
                title: req.body.title,
                description: req.body.description,
                category: req.body.category,
                image: "/uploads/gallery/" + req.file.filename
            });

            res.redirect("/admin/dashboard");

        } catch (error) {
            if (req.file) fs.unlinkSync(req.file.path);
            console.log(error);
            res.status(500).send("Unable to add image");
        }
    }
);

// Edit page
router.get("/gallery/:id/edit", isAdmin, async (req, res) => {
    const image = await Gallery.findById(req.params.id);

    if (!image) return res.status(404).send("Image not found");

    res.render("admin/editGallery", { image });
});

// Update image 
router.post(
    "/gallery/:id/edit",
    isAdmin,
    upload.single("image"),
    async (req, res) => {
        try {
            const image = await Gallery.findById(req.params.id);

            if (!image) return res.status(404).send("Image not found");

            image.title = req.body.title;
            image.description = req.body.description;
            image.category = req.body.category;

            if (req.file) {
                const oldPath = path.join(
                    __dirname,
                    "../public",
                    image.image.replace(/^\/+/, "")
                );

                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }

                image.image = "/uploads/gallery/" + req.file.filename;
            }

            await image.save();

            res.redirect("/admin/dashboard");

        } catch (error) {
            console.log(error);
            res.status(500).send("Unable to update image");
        }
    }
);

// Delete image
router.post(
    "/gallery/:id/delete",
    isAdmin,
    async (req, res) => {
        try {
            const image = await Gallery.findByIdAndDelete(
                req.params.id
            );

            if (image) {
                const imagePath = path.join(
                    __dirname,
                    "../public",
                    image.image.replace(/^\/+/, "")
                );

                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            }

            res.redirect("/admin/dashboard");

        } catch (error) {
            console.log(error);
            res.status(500).send("Unable to delete image");
        }
    }
);

// ===============================
// NOTICE MANAGEMENT
// ===============================

// All notices - Admin
router.get("/notices", isAdmin, async (req, res) => {
    try {
        const notices = await Notice.find().sort({ date: -1 });

        res.render("admin/notices", { notices });

    } catch (error) {
        console.log(error);
        res.status(500).send("Unable to load notices");
    }
});

// Add notice page
router.get("/notices/new", isAdmin, (req, res) => {
    res.render("admin/addNotice");
});

// Save new notice
router.post("/notices", isAdmin, async (req, res) => {
    try {
        const {
            title,
            date,
            category,
            description,
            fullMessage
        } = req.body;

        await Notice.create({
            title,
            date,
            category,
            description,
            fullMessage
        });

        res.redirect("/admin/notices");

    } catch (error) {
        console.log(error);
        res.status(500).send("Unable to add notice");
    }
});

// Edit notice page
router.get("/notices/:id/edit", isAdmin, async (req, res) => {
    try {
        const notice = await Notice.findById(req.params.id);

        if (!notice) {
            return res.status(404).send("Notice not found");
        }

        res.render("admin/editNotice", { notice });

    } catch (error) {
        console.log(error);
        res.status(500).send("Unable to load notice");
    }
});

// Update notice
router.post("/notices/:id/edit", isAdmin, async (req, res) => {
    try {
        const {
            title,
            date,
            category,
            description,
            fullMessage
        } = req.body;

        await Notice.findByIdAndUpdate(
            req.params.id,
            {
                title,
                date,
                category,
                description,
                fullMessage
            },
            { runValidators: true }
        );

        res.redirect("/admin/notices");

    } catch (error) {
        console.log(error);
        res.status(500).send("Unable to update notice");
    }
});

// Delete notice
router.post("/notices/:id/delete", isAdmin, async (req, res) => {
    try {
        await Notice.findByIdAndDelete(req.params.id);

        res.redirect("/admin/notices");

    } catch (error) {
        console.log(error);
        res.status(500).send("Unable to delete notice");
    }
});


module.exports = router;
