const getAllowedOrigins = () => {
  return (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export default function handler(req, res) {
  const allowedOrigins = getAllowedOrigins();
  const requestOrigin = req.headers.origin;

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  // Allow only configured frontend origins.
  if (requestOrigin) {
    if (!allowedOrigins.includes(requestOrigin)) {
      return res.status(403).json({
        success: false,
        message: "Origin not allowed."
      });
    }

    res.setHeader("Access-Control-Allow-Origin", requestOrigin);
  }

  // Handle browser preflight requests.
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET, OPTIONS");

    return res.status(405).json({
      success: false,
      message: "Method not allowed."
    });
  }

  return res.status(200).json({
    success: true,
    service: "EduConnect Notification Backend",
    message: "Backend is running successfully."
  });
}