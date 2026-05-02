import express from "express";
import axios from "axios";
import dotenv from "dotenv";
import { Log } from "../logging_middleware/logger.js";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Match the token audience host
const BASE_URL = "http://20.244.56.144/evaluation-service";
const NOTIFICATIONS_API = `${BASE_URL}/notifications`;

function getTopNotifications(data) {
  const priority = {
    Placement: 3,
    Result: 2,
    Event: 1
  };

  return [...data]
    .sort((a, b) => {
      const pA = priority[a.Type] || 0;
      const pB = priority[b.Type] || 0;

      if (pB !== pA) return pB - pA;

      return new Date(b.Timestamp || 0) - new Date(a.Timestamp || 0);
    })
    .slice(0, 10);
}

async function fetchNotifications() {
  for (let i = 0; i < 3; i++) {
    try {
      await Log("backend", "info", "service", `Fetching notifications attempt ${i + 1}`);

      const response = await axios.get(NOTIFICATIONS_API, {
        headers: {
          Authorization: `Bearer ${process.env.TOKEN}`,
          "Content-Type": "application/json"
        },
        timeout: 8000
      });

      return response;
    } catch (err) {
      console.log(`Retry ${i + 1} failed:`, err.response?.status || err.message);
      if (i === 2) throw err;
    }
  }
}

app.get("/notifications/priority", async (req, res) => {
  try {
    await Log("backend", "info", "controller", "Priority API hit");

    const response = await fetchNotifications();

    console.log("RAW RESPONSE:", response.data);

    const notifications =
      response.data?.notifications ||
      response.data?.data?.notifications ||
      response.data ||
      [];

    const result = getTopNotifications(notifications);

    await Log("backend", "info", "service", "Priority notifications sent");

    res.json(result);
  } catch (err) {
    console.error("ERROR:", err.response?.status, err.response?.data || err.message);

    await Log("backend", "error", "service", `Failed: ${err.message}`);

    res.status(err.response?.status || 500).json({
      error: err.response?.data || err.message
    });
  }
});

app.listen(PORT, () => {
  console.log("✅ Server running on 3000");
});

