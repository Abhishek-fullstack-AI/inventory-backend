import "dotenv/config";
import transporter from "./config/emailConfig.js";

try {
  await transporter.verify();
  console.log("Yahoo SMTP connection successful!");
} catch (error) {
  console.error("Yahoo SMTP connection failed:", error.message);
}