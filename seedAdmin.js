
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Admin = require("./models/Admin");

async function createAdmin() {
    try {
        await mongoose.connect(
            "mongodb://127.0.0.1:27017/school"
        );

        const existingAdmin = await Admin.findOne({
            email: process.env.ADMIN_EMAIL
        });

        if (existingAdmin) {
            console.log("Admin already exists!");
            return;
        }

        const hashedPassword = await bcrypt.hash(
            process.env.ADMIN_PASSWORD,
            12
        );

        await Admin.create({
            email: process.env.ADMIN_EMAIL,
            password: hashedPassword
        });

        console.log("Admin created successfully!");

    } catch (error) {
        console.log(error);
    } finally {
        await mongoose.disconnect();
    }
}

createAdmin();
