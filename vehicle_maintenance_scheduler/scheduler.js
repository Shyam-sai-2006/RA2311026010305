import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const LOG_API = "http://20.207.122.201/evaluation-service/logs";

export async function Log(stack, level, pkg, message) {
  try {
    await axios.post(
      LOG_API,
      {
        stack,
        level,
        package: pkg,
        message
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.TOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );
  } catch (err) {
    console.log("Log failed:", err.response?.data || err.message);
  }
}