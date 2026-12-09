import cloudinary from "@/lib/cloudinary";
import { cookies } from "next/headers";
import { extractCustomerRequestToken, verifyCustomerJwt } from "@/lib/serverAuth";

export const dynamic = "force-dynamic";

const MAX_DATA_URL_LENGTH = 8_000_000;
const ALLOWED_IMAGE_DATA_URL_REGEX =
  /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;

export async function POST(req) {
  try {
    const cookieStore = await cookies();
    const token = extractCustomerRequestToken(req, cookieStore);
    const auth = verifyCustomerJwt(token);
    if (!auth.ok) {
      return Response.json({ error: auth.error }, { status: auth.status });
    }

    const { file } = await req.json();
    if (!file || typeof file !== "string") {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }

    if (!ALLOWED_IMAGE_DATA_URL_REGEX.test(file) || file.length > MAX_DATA_URL_LENGTH) {
      return Response.json({ error: "Invalid image format or size" }, { status: 400 });
    }

    const result = await cloudinary.uploader.upload(file, {
      folder: "reviews",
      resource_type: "image",
    });

    return Response.json({ success: true, url: result.secure_url });
  } catch (err) {
    console.error("Cloudinary upload error:", err);
    return Response.json({ error: "Upload failed" }, { status: 500 });
  }
}
