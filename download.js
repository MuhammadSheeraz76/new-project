
/* ==========================================
   MS ENTERPRISES - SECURE DOWNLOAD PORTAL
========================================== */

const DOWNLOAD_SUPABASE_URL =
  "https://fibeglxfbmyiysvrxwgi.supabase.co";

const DOWNLOAD_SUPABASE_KEY =
  "sb_publishable_Fas9wJPeUZYeLxqN6PXjsA_m9BwF-y8";

const downloadForm = document.getElementById("downloadForm");
const downloadMessage = document.getElementById("downloadMessage");
const downloadResult = document.getElementById("downloadResult");
const downloadSubmitButton = document.getElementById(
  "downloadSubmitButton"
);


// Create Supabase client
if (!window.supabase || !window.supabase.createClient) {

  downloadMessage.textContent =
    "Connection unavailable. Please refresh the page.";

  throw new Error("Supabase library failed to load.");

}

const downloadClient = window.supabase.createClient(
  DOWNLOAD_SUPABASE_URL,
  DOWNLOAD_SUPABASE_KEY
);


// ==========================================
// CUSTOMER DOWNLOAD REQUEST
// ==========================================

downloadForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  const orderNumber = document
    .getElementById("downloadOrderNumber")
    .value.trim();

  const accessToken = document
    .getElementById("downloadAccessToken")
    .value.trim();

  // Basic validation
  if (!orderNumber || !/^[a-f0-9]{64}$/i.test(accessToken)) {

    downloadMessage.textContent =
      "Please enter a valid order number and 64-character access token.";

    downloadMessage.style.color = "#dc2626";
    return;

  }

  downloadSubmitButton.disabled = true;
  downloadSubmitButton.textContent = "Verifying Order...";

  downloadMessage.textContent =
    "Checking payment and download permissions...";

  downloadMessage.style.color = "#555";

  downloadResult.replaceChildren();
  downloadResult.hidden = true;

  try {

    // Call secure Supabase Edge Function
    const { data, error } =
      await downloadClient.functions.invoke(
        "create-secure-download",
        {
          body: {
            order_number: orderNumber,
            access_token: accessToken
          }
        }
      );

    if (error) {

      let message = error.message;

      if (error.context) {

        try {

          const responseBody = await error.context.json();

          if (responseBody.error) {
            message = responseBody.error;
          }

        } catch (parseError) {
          console.warn("Could not read server error.");
        }

      }

      throw new Error(message);

    }

    if (
      !data ||
      !data.success ||
      !data.download_url ||
      !data.file_name
    ) {

      throw new Error(
        data?.error || "Download could not be authorized."
      );

    }

    // Validate returned download URL
    const secureUrl = new URL(data.download_url);

    if (secureUrl.protocol !== "https:") {
      throw new Error("Invalid secure download link.");
    }

    // Show download result
    const heading = document.createElement("h3");
    heading.textContent = "Download Ready!";

    const fileName = document.createElement("p");
    fileName.textContent = "File: " + data.file_name;

    const remaining = document.createElement("p");
    remaining.textContent =
      "Remaining download attempts: " +
      data.remaining_downloads;

    const expiry = document.createElement("p");
    expiry.textContent =
      "This download link expires in 2 minutes.";

    const downloadLink = document.createElement("a");
    downloadLink.href = secureUrl.href;
    downloadLink.target = "_blank";
    downloadLink.rel = "noopener noreferrer";
    downloadLink.textContent = "Download Your Software";
    downloadLink.className = "secure-download-button";

    downloadResult.append(
      heading,
      fileName,
      remaining,
      expiry,
      downloadLink
    );

    downloadResult.hidden = false;

    downloadMessage.textContent =
      "Your payment and download access have been verified.";

    downloadMessage.style.color = "#15803d";

  } catch (error) {

    console.error("Download request failed:", error);

    downloadMessage.textContent =
      error.message || "Unable to process your download.";

    downloadMessage.style.color = "#dc2626";

  } finally {

    downloadSubmitButton.disabled = false;
    downloadSubmitButton.textContent = "Verify & Get Download";

  }

});
