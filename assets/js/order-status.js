
/* ==========================================
   MS ENTERPRISES - ORDER TRACKING
========================================== */

const STATUS_SUPABASE_URL =
  "https://fibeglxfbmyiysvrxwgi.supabase.co";

const STATUS_SUPABASE_KEY =
  "sb_publishable_Fas9wJPeUZYeLxqN6PXjsA_m9BwF-y8";

const statusClient = window.supabase.createClient(
  STATUS_SUPABASE_URL,
  STATUS_SUPABASE_KEY
);

const statusForm = document.getElementById("orderStatusForm");
const statusMessage = document.getElementById("orderStatusMessage");
const statusResult = document.getElementById("orderStatusResult");
const statusButton = document.getElementById("statusSubmitButton");

function addStatusRow(container, label, value) {
  const row = document.createElement("p");
  const strong = document.createElement("strong");

  strong.textContent = label + ": ";
  row.append(strong, document.createTextNode(String(value)));

  container.appendChild(row);
}

function formatStatusDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-PK");
}

statusForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  const orderNumber = document
    .getElementById("statusOrderNumber")
    .value.trim();

  const accessToken = document
    .getElementById("statusAccessToken")
    .value.trim();

  if (!/^[a-fA-F0-9]{64}$/.test(accessToken)) {
    statusMessage.textContent =
      "Please enter a valid 64-character access token.";
    return;
  }

  statusButton.disabled = true;
  statusButton.textContent = "Checking Order...";

  statusMessage.textContent = "Verifying your order...";
  statusResult.replaceChildren();
  statusResult.hidden = true;

  try {

    const { data, error } = await statusClient.functions.invoke(
      "get-digital-order-status",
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
          const response = await error.context.json();
          if (response.error) {
            message = response.error;
          }
        } catch (_) {}
      }

      throw new Error(message);
    }

    if (!data || !data.success || !data.order) {
      throw new Error(
        data?.error || "Unable to retrieve your order."
      );
    }

    const order = data.order;

    const heading = document.createElement("h3");
    heading.textContent = "Your Order Details";

    statusResult.appendChild(heading);

    addStatusRow(
      statusResult,
      "Order Number",
      order.order_number
    );

    addStatusRow(
      statusResult,
      "Amount",
      "Rs. " + Number(order.amount_pkr).toLocaleString("en-PK")
    );

    addStatusRow(
      statusResult,
      "Payment Status",
      String(order.payment_status).toUpperCase()
    );

    addStatusRow(
      statusResult,
      "Order Date",
      formatStatusDate(order.created_at)
    );

    addStatusRow(
      statusResult,
      "Payment Receipt",
      order.payment_proof_submitted
        ? "Submitted - Awaiting verification"
        : "Not submitted"
    );

    if (order.paid_at) {
      addStatusRow(
        statusResult,
        "Payment Approved",
        formatStatusDate(order.paid_at)
      );
    }

    if (order.download_expires_at) {
      addStatusRow(
        statusResult,
        "Download Expiry",
        formatStatusDate(order.download_expires_at)
      );
    }

    addStatusRow(
      statusResult,
      "Remaining Downloads",
      order.remaining_downloads
    );

    const downloadMessage = document.createElement("p");

    if (order.download_available) {

      downloadMessage.textContent =
        "Your payment is approved. Your secure download is available.";

      downloadMessage.className = "order-download-available";

      const downloadLink = document.createElement("a");

      downloadLink.href = "download.html";
      downloadLink.textContent = "Open My Downloads";
      downloadLink.className = "secure-download-button";

      statusResult.append(downloadMessage, downloadLink);

    } else {

      downloadMessage.textContent =
        order.payment_status === "pending"
          ? "Your payment is pending Admin verification. Download is currently locked."
          : order.payment_status === "paid"
            ? "Download access is expired or the download limit has been reached."
            : "Download is currently unavailable for this order.";

      downloadMessage.className = "order-download-pending";

      statusResult.appendChild(downloadMessage);

    }

    statusResult.hidden = false;
    statusMessage.textContent = "Order verified successfully.";

  } catch (error) {

    console.error("Order Status Error:", error);

    statusMessage.textContent =
      error.message || "Unable to check order status.";

  } finally {

    statusButton.disabled = false;
    statusButton.textContent = "Check Order Status";

  }

});
