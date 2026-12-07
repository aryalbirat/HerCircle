const express = require("express");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");
const cors = require("cors");
const dotenv = require("dotenv");
const app = express()
dotenv.config();

const  PORT = process.env.PORT || 8070;

app.use(cors());
app.use(bodyParser.json());

const authRoutes = require("./routes/auth.routes");
app.use("/api/auth", authRoutes);

const resourceRoutes = require("./routes/resource.routes");
app.use("/api/resources", resourceRoutes);

const userRoutes = require("./routes/user.routes");
app.use("/api/users", userRoutes);

app.use("/uploads", express.static("uploads"));

const adminRoutes = require("./routes/admin.routes");
app.use("/api/admin", adminRoutes);

const categoryRoutes = require("./routes/category.routes");
app.use("/api/categories", categoryRoutes);

const postRoutes = require("./routes/post.routes");
app.use("/api/posts", postRoutes);

const reportRoutes = require("./routes/report.routes");
app.use("/api/reports", reportRoutes);

const URI = process.env.MONGODB_URI;

mongoose.connect(URI)
  .then(() => {
    console.log("MongoDB connection success!");
  })
  .catch((err) => {
    console.log("MongoDB connection error:", err);
  });

app.listen(PORT, () => {
    console.log(`Server is up and running on port number: ${PORT}`)
});



