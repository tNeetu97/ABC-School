require("dotenv").config();
let express=require('express');
let app=express();
const PORT = process.env.PORT;
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const adminRoutes = require("./routes/admin");
const Gallery = require("./models/Gallery");
const Notice = require("./models/Notice");
 
const MONGO_URL = process.env.MONGO_URL;
const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);
app.use((req, res, next) => {
    console.log("REQ", req.method, req.url);
    res.on("finish", () => console.log("RES", req.url, res.statusCode));
    next();
});

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.set("trust proxy", 1);
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: MONGO_URL
    }),
    cookie: {
        httpOnly: true,
        secure: false,
        maxAge: 1000 * 60 * 60 * 2
    }
}));

app.use("/admin", adminRoutes);

const mongoose = require("mongoose"); 

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGO_URL, {
            serverSelectionTimeoutMS: 10000
        });

        console.log("MongoDB Atlas Connected");

        const server = app.listen(PORT || 3000, "0.0.0.0", () => {
    console.log(`Server started on port ${PORT}`);
});
server.keepAliveTimeout = 120000;
server.headersTimeout = 121000;
    } catch (err) {
        console.error("Server startup failed:", err);
        process.exit(1);
    }
}
app.get("/health", (req, res) => res.send("ok " + Math.round(process.uptime()) + "s"));

process.on("SIGTERM", () => {
    console.log("SIGTERM mila, Render app band kar raha hai");
    process.exit(0);
});
process.on("exit", (code) => console.log("App exit, code:", code));

setInterval(() => {
    const mb = Math.round(process.memoryUsage().rss / 1024 / 1024);
    console.log(`alive ${Math.round(process.uptime())}s, RAM ${mb}MB, mongo ${mongoose.connection.readyState}`);
}, 60000);

startServer();

//ejsMate-s
const ejsMate=require('ejs-mate');
app.engine('ejs',ejsMate);
//ejsMate-e
//ejs-s
const path=require('path');
// const nodemailer = require("nodemailer");
app.set("view engine",'ejs');
app.set('views',path.join(__dirname,'/views'))
//ejs-e
//static-s
app.use(express.static('public'));
app.use(express.static(path.join(__dirname,'/public')));
//static-e
// Nodemailer configuration
//paid on render
// const transporter = nodemailer.createTransport({ 
//     service: "gmail",
//     auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASS
//     }
// });
//page-s
app.get('/', async (req, res) => {
    try {
        const notices = await Notice.find({
            isPublished: true
        }).sort({ date: -1 });

        res.render('home.ejs', { notices });

    } catch (error) {
        console.log(error);
        res.status(500).send("Unable to load homepage");
    }
});
app.get('/about',(req,res)=>{
    res.render("about.ejs");
})
app.get('/courses',(req,res)=>{
    res.render("courses.ejs");
})
app.get('/admission',(req,res)=>{
    res.send("admission page");
})
app.get('/gallery', async (req, res) => {
    try {
        const images = await Gallery.find().sort({
            createdAt: -1
        });

        res.render("gallery.ejs", { images });

    } catch (error) {
        console.log(error);
        res.status(500).send("Unable to load gallery");
    }
});
app.get('/contact', (req, res) => {
    res.render("contact.ejs", {
        success: null,
        error: null
    });
});

app.get('/notice', async (req, res) => {
    try {
        const notices = await Notice.find({
            isPublished: true
        }).sort({ date: -1 });

        res.render('notice.ejs', { notices });

    } catch (error) {
        console.log(error);
        res.status(500).send("Unable to load notices");
    }
});

//page-e
// Contact form submission

app.post('/contact', async (req, res) => {
    try {
        const { name, email, phone, subject, message } = req.body;

        if (!name || !email || !phone || !subject || !message) {
            return res.status(400).render("contact.ejs", {
                error: "Please fill all fields."
            });
        }

        const { data, error } = await resend.emails.send({
            from: "ABC School <onboarding@resend.dev>",
            to: ["neetunee987@gmail.com"],
            replyTo: email,
            subject: `New Contact Message: ${subject}`,
            text: `
New Contact Form Submission

Name: ${name}
Email: ${email}
Phone: ${phone}
Subject: ${subject}

Message:
${message}
            `
        });

        if (error) {
            console.error("Resend Error:", error);
            throw new Error(error.message);
        }

        console.log("Email sent:", data.id);

        res.render("contact.ejs", {
            success: "Your message has been sent successfully!"
        });

    } catch (error) {
        console.log("Email Error:", error);

        res.status(500).render("contact.ejs", {
            error: "Unable to send your message. Please try again."
        });
    }
});


// app.listen(PORT, () => {
//     console.log(`Server running on port ${PORT}`);
// });