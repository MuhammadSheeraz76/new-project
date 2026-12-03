
/* ==========================================
   MS ENTERPRISES - PUBLIC DIGITAL STORE
========================================== */

const STORE_URL =
  "https://fibeglxfbmyiysvrxwgi.supabase.co";

const STORE_KEY =
  "sb_publishable_Fas9wJPeUZYeLxqN6PXjsA_m9BwF-y8";

const storeGrid = document.getElementById("digitalProductGrid");
const storeNotice = document.getElementById("storeNotice");


// Create public Supabase client
if (!window.supabase || !window.supabase.createClient) {

  storeNotice.textContent =
    "Store connection unavailable. Please refresh the page.";

  throw new Error("Supabase library not loaded.");

}

const storeClient = window.supabase.createClient(
  STORE_URL,
  STORE_KEY
);


// Product type labels
const productTypeLabels = {
  offline_software: "Offline Software",
  game: "Game",
  application: "Application",
  website_project: "Website Project",
  other: "Digital Product"
};


// Create safe HTML elements
function createStoreElement(tag, className, text) {

  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text !== undefined && text !== null) {
    element.textContent = String(text);
  }

  return element;

}


// Display product card
function createDigitalProductCard(product) {

  const card = createStoreElement(
    "article",
    "product-card digital-product-card"
  );

  const cardTop = createStoreElement("div", "card-top");

  cardTop.appendChild(
    createStoreElement("span", "product-tag", "DIGITAL PRODUCT")
  );

  card.appendChild(cardTop);


  // Product image
  if (product.image_url) {

    try {

      const imageUrl = new URL(
        product.image_url,
        window.location.href
      );

      if (
        imageUrl.protocol === "https:" ||
        imageUrl.protocol === "http:"
      ) {

        const image = document.createElement("img");

        image.src = imageUrl.href;
        image.alt = product.name;
        image.loading = "lazy";

        card.appendChild(
          createStoreElement("div", "digital-product-image")
        );

        card.lastElementChild.appendChild(image);

      }

    } catch (error) {
      console.warn("Invalid product image URL:", error);
    }

  }


  // Product type
  const productType = productTypeLabels[product.product_type] ||
    "Digital Product";

  card.appendChild(
    createStoreElement("p", "digital-product-type", productType)
  );


  // Product name
  card.appendChild(
    createStoreElement("h3", "", product.name)
  );


  // Product description
  const description =
    product.short_description ||
    product.description ||
    "Discover this digital product from MS Enterprises.";

  card.appendChild(
    createStoreElement("p", "card-description", description)
  );


  // Product price
  const price = Number(product.price_pkr);

  card.appendChild(
    createStoreElement(
      "div",
      "digital-product-price",
      "Rs. " + price.toLocaleString("en-PK")
    )
  );


  // Version
  if (product.version) {

    card.appendChild(
      createStoreElement(
        "p",
        "digital-product-version",
        "Version: " + product.version
      )
    );

  }


  // Customer Buy Now button

const buyButton = document.createElement("button");

buyButton.type = "button";
buyButton.className = "digital-buy-button";

if (price > 0) {

  buyButton.textContent = "Buy Now";

  buyButton.addEventListener("click", () => {
    openCheckout(product);
  });

} else {

  buyButton.textContent = "Free Download Coming Soon";
  buyButton.disabled = true;

}

card.appendChild(buyButton);

  return card;
}


// Load published digital products
async function loadPublicProducts() {

  if (!storeGrid || !storeNotice) {
    return;
  }

  storeNotice.textContent = "Loading digital products...";

  storeGrid.replaceChildren();

  const { data, error } = await storeClient
    .from("products")
    .select(`
      id,
      name,
      short_description,
      description,
      image_url,
      status,
      product_type,
      price_pkr,
      version,
      is_downloadable
    `)
    .eq("is_published", true)
    .eq("is_downloadable", true)
    .in("status", ["featured", "available"])
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });


  if (error) {

    console.error("Digital Store Error:", error);

    storeNotice.textContent =
      "Unable to load products. Please refresh the page.";

    return;

  }


  if (!data || data.length === 0) {

    storeNotice.textContent =
      "No downloadable products are available yet. New releases will appear here.";

    return;

  }


  storeNotice.textContent =
    data.length + " digital product(s) available.";

  data.forEach(product => {

    storeGrid.appendChild(
      createDigitalProductCard(product)
    );

  });

}


// Start Digital Store
loadPublicProducts();


// ==========================================
// CUSTOMER CHECKOUT - MS ENTERPRISES
// ==========================================

const checkoutModal =
  document.getElementById("checkoutModal");

const checkoutForm =
  document.getElementById("checkoutForm");

const checkoutClose =
  document.getElementById("checkoutClose");

const checkoutMessage =
  document.getElementById("checkoutMessage");

const checkoutSuccess =
  document.getElementById("checkoutSuccess");

const checkoutSubmitButton =
  document.getElementById("checkoutSubmitButton");


// ==========================================
// OPEN CHECKOUT
// ==========================================

function openCheckout(product) {

  checkoutForm.reset();

  checkoutForm.hidden = false;
  checkoutSuccess.hidden = true;

  checkoutMessage.textContent = "";

  document.getElementById(
    "checkoutProductId"
  ).value = product.id;

  document.getElementById(
    "checkoutProductName"
  ).textContent = product.name;

  document.getElementById(
    "checkoutProductPrice"
  ).textContent =
    "Rs. " +
    Number(product.price_pkr).toLocaleString("en-PK");

  checkoutModal.hidden = false;

  document.body.style.overflow = "hidden";

}


// ==========================================
// CLOSE CHECKOUT
// ==========================================

function closeCheckout() {

  checkoutModal.hidden = true;
  document.body.style.overflow = "";

}

checkoutClose.addEventListener("click", closeCheckout);

checkoutModal.addEventListener("click", event => {

  if (event.target === checkoutModal) {
    closeCheckout();
  }

});


// ==========================================
// CUSTOMER ORDER SUBMISSION
// ==========================================

checkoutForm.addEventListener("submit", async event => {

  event.preventDefault();

  const productId = document.getElementById(
    "checkoutProductId"
  ).value;

  const customerName = document.getElementById(
    "checkoutCustomerName"
  ).value.trim();

  const customerEmail = document.getElementById(
    "checkoutCustomerEmail"
  ).value.trim();

  const customerPhone = document.getElementById(
    "checkoutCustomerPhone"
  ).value.trim();

  checkoutSubmitButton.disabled = true;
  checkoutSubmitButton.textContent = "Creating Order...";

  checkoutMessage.textContent =
    "Please wait, your order is being created...";

  try {

    const { data, error } =
      await storeClient.functions.invoke(
        "create-digital-order",
        {
          body: {
            product_id: productId,
            customer_name: customerName,
            customer_email: customerEmail,
            customer_phone: customerPhone
          }
        }
      );


    if (error) {

      let errorMessage = error.message;

      if (error.context) {

        try {

          const responseBody = await error.context.json();

          if (responseBody.error) {
            errorMessage = responseBody.error;
          }

        } catch (parseError) {
          console.warn("Could not read error response.");
        }

      }

      throw new Error(errorMessage);

    }


    if (
      !data ||
      !data.success ||
      !data.order ||
      !data.access_token
    ) {

      throw new Error(
        data?.error || "Order could not be created."
      );

    }


    // ======================================
    // SHOW ORDER SUCCESS
    // ======================================

    checkoutForm.hidden = true;
    checkoutSuccess.hidden = false;

    checkoutSuccess.replaceChildren();

    const successHeading =
      document.createElement("h3");

    successHeading.textContent =
      "Your Order Has Been Created!";

    const orderNumber =
      document.createElement("p");

    orderNumber.textContent =
      "Order Number: " + data.order.order_number;

    const orderAmount =
      document.createElement("p");

    orderAmount.textContent =
      "Amount: Rs. " +
      Number(data.order.amount_pkr).toLocaleString("en-PK");

    const orderStatus =
      document.createElement("p");

    orderStatus.textContent =
      "Payment Status: PENDING";

    const accessTitle =
      document.createElement("h4");

    accessTitle.textContent =
      "Your Private Order Access Token";

    const accessCode =
      document.createElement("code");

    accessCode.textContent = data.access_token;

    const accessWarning =
      document.createElement("p");

    accessWarning.textContent =
      "Save this private token safely. You will need it to access your order later. Do not share it with anyone.";

    const copyButton =
      document.createElement("button");

    copyButton.type = "button";
    copyButton.textContent = "Copy Access Token";

    copyButton.addEventListener("click", async () => {

      try {

        await navigator.clipboard.writeText(
          data.access_token
        );

        copyButton.textContent = "Copied Successfully!";

      } catch (error) {

        accessWarning.textContent =
          "Please select and copy the token manually.";

      }

    });

    const nextMessage =
      document.createElement("p");

    nextMessage.textContent =
      "Your order is waiting for payment. Payment instructions will be provided separately. No download is available yet.";

    checkoutSuccess.append(
      successHeading,
      orderNumber,
      orderAmount,
      orderStatus,
      accessTitle,
      accessCode,
      copyButton,
      accessWarning,
      nextMessage
    );


// ==========================================
// PAYMENT SETUP NOTICE & RECEIPT FORM
// ==========================================

const paymentSetupNotice = document.createElement("div");
paymentSetupNotice.className = "payment-setup-notice";

const paymentHeading = document.createElement("h4");
paymentHeading.textContent = "Payment Options Coming Soon";

const paymentMessage = document.createElement("p");
paymentMessage.textContent =
  "Our approved online payment channel is being configured. Please do not transfer any money until official payment instructions appear here.";

paymentSetupNotice.append(
  paymentHeading,
  paymentMessage
);

checkoutSuccess.appendChild(paymentSetupNotice);


// Receipt submission form - disabled until merchant approval


// ==========================================
// PAYMENT PROOF FORM - MS ENTERPRISES
// ==========================================

const proofForm = document.createElement("form");
proofForm.id = "customerPaymentProofForm";
proofForm.className = "payment-proof-form";

// Keep private order credentials in the form's hidden fields
const proofOrderNumber = document.createElement("input");
proofOrderNumber.type = "hidden";
proofOrderNumber.name = "order_number";
proofOrderNumber.value = data.order.order_number;

const proofAccessToken = document.createElement("input");
proofAccessToken.type = "hidden";
proofAccessToken.name = "access_token";
proofAccessToken.value = data.access_token;

proofForm.append(proofOrderNumber, proofAccessToken);

const proofHeading = document.createElement("h4");
proofHeading.textContent = "Submit Payment Proof";

const proofReferenceLabel = document.createElement("label");
proofReferenceLabel.textContent = "Transaction Reference";

const proofReference = document.createElement("input");
proofReference.type = "text";
proofReference.id = "paymentReference";
proofReference.name = "payment_reference";
proofReference.placeholder = "Enter transaction reference";
proofReference.maxLength = 120;
proofReference.required = true;

const proofFileLabel = document.createElement("label");
proofFileLabel.textContent = "Payment Receipt";

const proofFile = document.createElement("input");
proofFile.type = "file";
proofFile.id = "paymentReceipt";
proofFile.name = "receipt";
proofFile.accept = ".jpg,.jpeg,.png,.pdf";
proofFile.required = true;

const proofButton = document.createElement("button");
proofButton.type = "submit";
proofButton.disabled = true;
proofButton.textContent = "Payment Submission Coming Soon";

const proofFields = document.createElement("fieldset");
proofFields.disabled = true;
proofFields.append(
  proofReferenceLabel,
  proofReference,
  proofFileLabel,
  proofFile,
  proofButton
);

const proofNote = document.createElement("p");
proofNote.textContent =
  "Receipt submission will activate after official payment channel approval.";

proofForm.append(
  proofHeading,
  proofFields,
  proofNote
);

// Connect the form to the secure Edge Function
proofForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  const selectedFile = proofFile.files[0];

  if (!proofReference.value.trim() || !selectedFile) {
    proofNote.textContent =
      "Please enter transaction reference and select your receipt.";
    return;
  }

  if (selectedFile.size > 5 * 1024 * 1024) {
    proofNote.textContent =
      "Receipt must be smaller than 5 MB.";
    return;
  }

  proofButton.disabled = true;
  proofButton.textContent = "Submitting Receipt...";

  try {

    const formData = new FormData();

    formData.append(
      "order_number",
      proofOrderNumber.value
    );

    formData.append(
      "access_token",
      proofAccessToken.value
    );

    formData.append(
      "payment_reference",
      proofReference.value.trim()
    );

    formData.append(
      "receipt",
      selectedFile
    );

    const { data: result, error } =
      await storeClient.functions.invoke(
        "submit-payment-proof",
        { body: formData }
      );

    if (error) {
      let message = error.message;

      if (error.context) {
        try {
          const responseBody = await error.context.json();
          if (responseBody.error) {
            message = responseBody.error;
          }
        } catch (_) {}
      }

      throw new Error(message);
    }

    if (!result || !result.success) {
      throw new Error(
        result?.error || "Receipt submission failed."
      );
    }

    proofNote.textContent =
      "Receipt submitted successfully. Your payment is awaiting Admin verification.";

    proofReference.disabled = true;
    proofFile.disabled = true;
    proofButton.textContent = "Receipt Submitted";

  } catch (error) {

    console.error("Payment Proof Error:", error);

    proofNote.textContent =
      error.message || "Unable to submit receipt.";

    proofButton.disabled = false;
    proofButton.textContent = "Submit Payment Proof";

  }

});

checkoutSuccess.appendChild(proofForm);



  } catch (error) {

    console.error("Checkout Error:", error);

    checkoutMessage.textContent =
      error.message || "Something went wrong. Please try again.";

  } finally {

    checkoutSubmitButton.disabled = false;

    checkoutSubmitButton.textContent =
      "Create Order";

  }

});

// Temporary local checkout test button
if (
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
) {
  const testButton = document.createElement("button");

  testButton.type = "button";
  testButton.className = "digital-buy-button";
  testButton.textContent = "Test Checkout (Local Only)";

  testButton.addEventListener("click", () => {
    openCheckout({
      id: "36df8426-eeb0-4249-85bf-4f84d707fc6c",
      name: "MS Test Software",
      price_pkr: 10000
    });
  });

  storeNotice.insertAdjacentElement("afterend", testButton);
}

// Temporary local checkout test button
if (
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
) {
  const testButton = document.createElement("button");

  testButton.type = "button";
  testButton.className = "digital-buy-button";
  testButton.textContent = "Test Checkout (Local Only)";

  testButton.addEventListener("click", () => {
    openCheckout({
      id: "36df8426-eeb0-4249-85bf-4f84d707fc6c",
      name: "MS Test Software",
      price_pkr: 10000
    });
  });

  storeNotice.insertAdjacentElement("afterend", testButton);
}


// ==========================================
// PUBLIC CLIENTS & PARTNERS
// ==========================================


async function loadPublicPartners() {
  const partnersGrid = document.getElementById("partnersGrid");
  const partnersNotice = document.getElementById("partnersNotice");

  if (!partnersGrid) return;

  try {
    const { data, error } = await storeClient
      .from("partners")
      .select("id, name, logo_url, website_url")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error) throw error;

    partnersGrid.replaceChildren();

    if (!data || data.length === 0) {
      partnersGrid.textContent = "Our trusted clients will appear here soon.";
      return;
    }

    const createLogoGroup = () => {
      const group = document.createElement("div");
      group.className = "trusted-logo-group";

      data.forEach(partner => {
        const item = document.createElement("div");
        item.className = "trusted-logo-item";

        const addLogo = (container) => {
          if (partner.logo_url) {
            const image = document.createElement("img");
            image.src = partner.logo_url;
            image.alt = partner.name + " logo";
            image.loading = "lazy";
            container.appendChild(image);
          } else {
            container.textContent = partner.name;
          }
        };

        if (partner.website_url) {
          try {
            const url = new URL(partner.website_url);

            if (["https:", "http:"].includes(url.protocol)) {
              const link = document.createElement("a");
              link.href = url.href;
              link.target = "_blank";
              link.rel = "noopener noreferrer";
              link.setAttribute("aria-label", partner.name);
              addLogo(link);
              item.appendChild(link);
            } else {
              addLogo(item);
            }
          } catch {
            addLogo(item);
          }
        } else {
          addLogo(item);
        }

        group.appendChild(item);
      });

      return group;
    };

    // Two identical groups create a seamless moving loop
    partnersGrid.appendChild(createLogoGroup());

    const secondGroup = createLogoGroup();
    secondGroup.setAttribute("aria-hidden", "true");
    partnersGrid.appendChild(secondGroup);

    if (partnersNotice) {
      partnersNotice.remove();
    }

  } catch (error) {
    console.error("Public Partners Error:", error);
    partnersGrid.textContent = "Unable to load our clients. Please refresh.";
  }
}

// Load clients from Supabase
loadPublicPartners();


// ==========================================
// LOAD TEAM MEMBERS FROM SUPABASE
// ==========================================

async function loadPublicTeam() {
  const teamGrid = document.getElementById("publicTeamGrid");

  if (!teamGrid) return;

  teamGrid.textContent = "Loading our team...";

  try {
    const { data, error } = await storeClient
      .from("team_members")
      .select("id, name, designation, bio, photo_url, is_active, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) throw error;

    teamGrid.replaceChildren();

    if (!data || data.length === 0) {
      teamGrid.textContent = "Our team members will appear here soon.";
      return;
    }

    data.forEach(member => {
      const card = document.createElement("article");
      card.className = "team-member-card";

      const photoContainer = document.createElement("div");
      photoContainer.className = "team-member-photo";

      if (member.photo_url) {
        const image = document.createElement("img");
        image.src = member.photo_url;
        image.alt = member.name + " - " + member.designation;
        image.loading = "lazy";

        photoContainer.appendChild(image);
      } else {
        photoContainer.textContent =
          (member.name || "M").charAt(0).toUpperCase();
        photoContainer.classList.add("team-photo-placeholder");
      }

      const details = document.createElement("div");
      details.className = "team-member-details";

      const name = document.createElement("h3");
      name.textContent = member.name;

      const designation = document.createElement("span");
      designation.className = "team-member-designation";
      designation.textContent = member.designation;

      details.append(name, designation);

      if (member.bio) {
        const bio = document.createElement("p");
        bio.className = "team-member-bio";
        bio.textContent = member.bio;
        details.appendChild(bio);
      }

      card.append(photoContainer, details);
      teamGrid.appendChild(card);
    });

  } catch (error) {
    console.error("Public Team Loading Error:", error);
    teamGrid.textContent =
      "Unable to load our team. Please refresh the page.";
  }
}

// Load published team members
loadPublicTeam();
