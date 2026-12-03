
// ==========================================
// MS ENTERPRISES - ADMIN PANEL
// Supabase Configuration
// ==========================================

const SUPABASE_URL = "https://fibeglxfbmyiysvrxwgi.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_Fas9wJPeUZYeLxqN6PXjsA_m9BwF-y8";

// Create Supabase client
if (!window.supabase || !window.supabase.createClient) {
  throw new Error("Supabase library load nahi hui. Internet connection check karein.");
}

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

// ==========================================
// HTML ELEMENTS
// ==========================================

const loginForm = document.getElementById("adminLoginForm");
const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("adminDashboard");

const emailInput = document.getElementById("adminEmail");
const passwordInput = document.getElementById("adminPassword");

const loginButton = document.getElementById("loginButton");
const logoutButton = document.getElementById("logoutButton");

const authMessage = document.getElementById("authMessage");
const adminName = document.getElementById("adminName");
const loggedInEmail = document.getElementById("loggedInEmail");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function showMessage(message, type = "info") {
  authMessage.textContent = message;

  if (type === "error") {
    authMessage.style.color = "#dc2626";
  } else if (type === "success") {
    authMessage.style.color = "#15803d";
  } else {
    authMessage.style.color = "#555";
  }
}

function showLogin() {
  document.body.classList.remove("dashboard-mode");
  loginPanel.hidden = false;
  dashboard.hidden = true;
}

function showDashboard(profile, user) {
  document.body.classList.add("dashboard-mode");

  loginPanel.hidden = true;
  dashboard.hidden = false;

  adminName.textContent = profile.full_name || "Admin";
  loggedInEmail.textContent = user.email || "";
  loadProducts();
  loadOrders();
  loadTestimonials();
  loadThemeSettings();
  loadPartners();
}

// ==========================================
// VERIFY ADMIN PROFILE
// ==========================================

async function verifyAdmin(user) {
  const { data: profile, error } = await supabaseClient
    .from("admin_profiles")
    .select("full_name, is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(
      "Admin permission check nahi ho saka: " + error.message
    );
  }

  if (!profile || profile.is_active !== true) {
    throw new Error(
      "Aapke account ko active Admin access nahi mila."
    );
  }

  return profile;
}

// ==========================================
// ADMIN LOGIN
// ==========================================

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      showMessage("Email aur password dono enter karein.", "error");
      return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Please wait...";
    showMessage("Supabase se login verify ho raha hai...");

    try {
      const { data, error } =
        await supabaseClient.auth.signInWithPassword({
          email: email,
          password: password
        });

      if (error) {
        throw new Error("Login failed: " + error.message);
      }

      const profile = await verifyAdmin(data.user);

      showDashboard(profile, data.user);
      showMessage("Admin login successful!", "success");

    } catch (error) {
      await supabaseClient.auth.signOut();
      showLogin();
      showMessage(error.message, "error");

    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "Login to Dashboard";
    }
  });
}

// ==========================================
// CHECK EXISTING LOGIN SESSION
// ==========================================

async function checkExistingSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    showMessage("Session check failed: " + error.message, "error");
    return;
  }

  if (data.session && data.session.user) {
    try {
      const profile = await verifyAdmin(data.session.user);

      showDashboard(profile, data.session.user);

    } catch (error) {
      await supabaseClient.auth.signOut();
      showLogin();
      showMessage(error.message, "error");
    }
  }
}

// ==========================================
// ADMIN LOGOUT
// ==========================================

if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    logoutButton.textContent = "Logging out...";

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      showMessage("Logout failed: " + error.message, "error");
      logoutButton.disabled = false;
      logoutButton.textContent = "Logout";
      return;
    }

    showLogin();
    passwordInput.value = "";
    showMessage("Successfully logged out.", "success");

    logoutButton.disabled = false;
    logoutButton.textContent = "Logout";
  });
}

// Start session check
checkExistingSession();

// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

const navButtons = document.querySelectorAll(
  ".admin-nav .nav-item"
);

const dashboardSections = document.querySelectorAll(
  ".dashboard-section"
);

const pageTitle = document.querySelector(
  ".admin-topbar h1"
);

navButtons.forEach(button => {
  button.addEventListener("click", () => {

    const sectionName = button.dataset.section;

    // Active navigation button
    navButtons.forEach(item => {
      item.classList.toggle("active", item === button);
    });

    // Show selected dashboard section
    dashboardSections.forEach(section => {
      section.classList.toggle(
        "active",
        section.id === "panel-" + sectionName
      );
    });

    // Update dashboard heading
    const heading = document.querySelector(
      "#panel-" + sectionName + " h2"
    );

    if (heading && pageTitle) {
      pageTitle.textContent = heading.textContent;
    }

  });
});


// ==========================================
// MS ENTERPRISES - PRODUCT MANAGEMENT
// PRIVATE SOFTWARE FILE UPLOAD
// ==========================================

const productForm = document.getElementById("productForm");
const productMessage = document.getElementById("productMessage");
const productList = document.getElementById("productsList");

const productSubmitButton = document.getElementById(
  "productSubmitButton"
);

// Display product messages
function setProductMessage(message, type = "info") {
  productMessage.textContent = message;

  productMessage.style.color =
    type === "error" ? "#dc2626" :
    type === "success" ? "#15803d" : "#555";
}


// Generate a unique product slug
function createProductSlug(name) {
  const cleanName = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return cleanName + "-" + Date.now();
}



// ==========================================
// PRODUCT MANAGEMENT - EDIT / DELETE / PUBLISH
// ==========================================

const productFormTitle = document.getElementById("productFormTitle");
const cancelProductEdit = document.getElementById("cancelProductEdit");

let editingProduct = null;


// Reset product form
function resetProductEditor() {

  editingProduct = null;

  productForm.reset();

  if (productFormTitle) {
    productFormTitle.textContent = "Add New Product";
  }

  if (productSubmitButton) {
    productSubmitButton.textContent = "Save Product";
  }

  if (cancelProductEdit) {
    cancelProductEdit.hidden = true;
  }

}


// ==========================================
// LOAD PRODUCTS
// ==========================================

async function loadProducts() {

  if (!productList) return;

  productList.textContent = "Loading products...";

  const { data, error } = await supabaseClient
    .from("products")
    .select(`
      id,
      name,
      slug,
      description,
      short_description,
      image_url,
      status,
      is_published,
      sort_order,
      product_type,
      price_pkr,
      version,
      file_storage_path,
      file_name,
      file_size_bytes,
      is_downloadable
    `)
    .order("created_at", { ascending: false });

  if (error) {
    productList.textContent =
      "Products load error: " + error.message;
    return;
  }

  productList.replaceChildren();

  if (!data || data.length === 0) {
    productList.textContent = "Abhi koi product add nahi hua.";
    return;
  }

  data.forEach(product => {

    const card = document.createElement("div");
    card.className = "product-row";

    const name = document.createElement("h4");
    name.textContent = product.name;

    const details = document.createElement("p");
    details.textContent =
      "Price: Rs. " +
      Number(product.price_pkr || 0).toLocaleString("en-PK") +
      " | Type: " + product.product_type +
      " | Status: " + product.status;

    const version = document.createElement("p");
    version.textContent =
      "Version: " + (product.version || "Not specified");

    const availability = document.createElement("p");
    availability.textContent =
      (product.is_published ? "Published" : "Unpublished") +
      " | " +
      (product.is_downloadable ? "File uploaded" : "No download file");

    const fileDetails = document.createElement("p");
    fileDetails.textContent =
      "File: " + (product.file_name || "Not uploaded");

    const actions = document.createElement("div");
    actions.className = "product-actions";


    // EDIT BUTTON

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit Product";

    editButton.addEventListener("click", () => {

      editingProduct = product;

      document.getElementById("productName").value =
        product.name || "";

      document.getElementById("productType").value =
        product.product_type || "offline_software";

      document.getElementById("productPrice").value =
        product.price_pkr ?? 0;

      document.getElementById("productVersion").value =
        product.version || "";

      document.getElementById("productDescription").value =
        product.description || "";

      document.getElementById("productShortDescription").value =
        product.short_description || "";

      document.getElementById("productImage").value =
        product.image_url || "";

      document.getElementById("productStatus").value =
        product.status || "available";

      document.getElementById("productSortOrder").value =
        product.sort_order ?? 0;

      document.getElementById("productPublished").checked =
        Boolean(product.is_published);

      document.getElementById("productFile").value = "";

      productFormTitle.textContent = "Edit Product";

      productSubmitButton.textContent = "Update Product";

      cancelProductEdit.hidden = false;

      setProductMessage(
        product.file_name
          ? "Current file: " + product.file_name +
            ". Nayi file select na karein to purani file rahegi."
          : "Edit product details below."
      );

      productForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

    });


    // PUBLISH / UNPUBLISH BUTTON

    const publishButton = document.createElement("button");
    publishButton.type = "button";
    publishButton.textContent =
      product.is_published ? "Unpublish" : "Publish";

    publishButton.addEventListener("click", async () => {

      const nextStatus = !product.is_published;

      const digitalTypes = [
        "offline_software",
        "game",
        "application"
      ];

      if (
        nextStatus &&
        digitalTypes.includes(product.product_type) &&
        (!product.file_storage_path || !product.is_downloadable)
      ) {

        alert(
          "Publish karne se pehle software/game ki file upload karein."
        );

        return;
      }

      const confirmed = window.confirm(
        nextStatus
          ? "Kya aap is product ko website par publish karna chahte hain?"
          : "Kya aap is product ko website se unpublish karna chahte hain?"
      );

      if (!confirmed) return;

      publishButton.disabled = true;

      try {

        const { error: updateError } = await supabaseClient
          .from("products")
          .update({
            is_published: nextStatus,
            updated_at: new Date().toISOString()
          })
          .eq("id", product.id);

        if (updateError) {
          throw updateError;
        }

        setProductMessage(
          nextStatus
            ? "Product successfully published!"
            : "Product successfully unpublished!",
          "success"
        );

        await loadProducts();

      } catch (error) {

        alert("Publish update failed: " + error.message);
        publishButton.disabled = false;

      }

    });


    // DELETE BUTTON

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete Product";

    deleteButton.addEventListener("click", async () => {

      const confirmed = window.confirm(
        "Kya aap '" + product.name + "' delete karna chahte hain?"
      );

      if (!confirmed) return;

      deleteButton.disabled = true;

      try {

        // Check existing customer orders first

        const { count, error: countError } = await supabaseClient
          .from("digital_orders")
          .select("id", {
            count: "exact",
            head: true
          })
          .eq("product_id", product.id);

        if (countError) {
          throw countError;
        }

        // Preserve products with customer order history

        if (count > 0) {

          const { error: unpublishError } = await supabaseClient
            .from("products")
            .update({
              is_published: false,
              updated_at: new Date().toISOString()
            })
            .eq("id", product.id);

          if (unpublishError) {
            throw unpublishError;
          }

          alert(
            "Is product ke " + count +
            " customer order(s) hain. Order history aur customer downloads safe rakhne ke liye product unpublish kar diya gaya hai, delete nahi kiya."
          );

          await loadProducts();
          return;

        }


        // Delete product database record

        const { data: deletedRows, error: deleteError } =
          await supabaseClient
            .from("products")
            .delete()
            .eq("id", product.id)
            .select("id");

        if (deleteError) {
          throw deleteError;
        }

        if (!deletedRows || deletedRows.length === 0) {
          throw new Error("Product delete confirm nahi ho saka.");
        }


        // Remove private software file after DB deletion

        if (product.file_storage_path) {

          const { error: storageError } = await supabaseClient
            .storage
            .from("digital-products")
            .remove([product.file_storage_path]);

          if (storageError) {

            console.warn(
              "Product deleted, but private file cleanup failed:",
              storageError
            );

            alert(
              "Product record delete ho gaya, lekin uski private file Storage se remove nahi ho saki. Admin se cleanup karwana hoga."
            );

          }

        }

        setProductMessage(
          "Product successfully deleted!",
          "success"
        );

        await loadProducts();

      } catch (error) {

        alert("Delete failed: " + error.message);
        deleteButton.disabled = false;

      }

    });


    actions.append(
      editButton,
      publishButton,
      deleteButton
    );

    card.append(
      name,
      details,
      version,
      availability,
      fileDetails,
      actions
    );

    productList.appendChild(card);

  });

}


// ==========================================
// SAVE / UPDATE PRODUCT
// ==========================================

if (productForm) {

  productForm.addEventListener("submit", async event => {

    event.preventDefault();

    let uploadedPath = null;

    const productName = document
      .getElementById("productName").value.trim();

    const productType = document
      .getElementById("productType").value;

    const productPrice = Number(
      document.getElementById("productPrice").value
    );

    const productVersion = document
      .getElementById("productVersion").value.trim();

    const selectedFile = document
      .getElementById("productFile").files[0];

    const fileRequiredTypes = [
      "offline_software",
      "game",
      "application"
    ];

    const allowedExtensions = [
      ".zip",
      ".exe",
      ".msi",
      ".apk",
      ".7z",
      ".rar"
    ];

    const isEditing = Boolean(editingProduct);

    const existingFilePath =
      editingProduct?.file_storage_path || null;

    if (!productName) {
      setProductMessage("Product name enter karein.", "error");
      return;
    }

    if (!Number.isFinite(productPrice) || productPrice < 0) {
      setProductMessage("Valid price enter karein.", "error");
      return;
    }

    if (
      fileRequiredTypes.includes(productType) &&
      !selectedFile &&
      !existingFilePath
    ) {
      setProductMessage(
        "Software, Game aur Application ke liye file zaroori hai.",
        "error"
      );
      return;
    }

    if (selectedFile) {

      const extension = selectedFile.name
        .toLowerCase()
        .slice(selectedFile.name.lastIndexOf("."));

      if (!allowedExtensions.includes(extension)) {
        setProductMessage(
          "Ye file format allowed nahi hai.",
          "error"
        );
        return;
      }

    }

    productSubmitButton.disabled = true;

    productSubmitButton.textContent =
      isEditing ? "Updating Product..." : "Saving Product...";

    setProductMessage("Product process ho raha hai...");

    try {

      // 1. Upload replacement file if selected

      if (selectedFile) {

        const safeFileName = selectedFile.name
          .replace(/[^a-zA-Z0-9._-]/g, "_");

        uploadedPath =
          "products/" +
          Date.now() +
          "-" +
          Math.random().toString(36).slice(2, 9) +
          "-" +
          safeFileName;

        const { error: uploadError } = await supabaseClient
          .storage
          .from("digital-products")
          .upload(uploadedPath, selectedFile, {
            cacheControl: "3600",
            contentType:
              selectedFile.type || "application/octet-stream",
            upsert: false
          });

        if (uploadError) {
          throw new Error(
            "File upload failed: " + uploadError.message
          );
        }

      }


      // 2. Keep old file when no replacement is selected

      const fileStoragePath =
        uploadedPath || existingFilePath;

      const productRecord = {

        name: productName,

        slug: isEditing
          ? editingProduct.slug
          : createProductSlug(productName),

        description:
          document.getElementById("productDescription").value.trim() || null,

        short_description:
          document.getElementById("productShortDescription").value.trim() || null,

        image_url:
          document.getElementById("productImage").value.trim() || null,

        status:
          document.getElementById("productStatus").value,

        is_published:
          document.getElementById("productPublished").checked,

        sort_order:
          Number(document.getElementById("productSortOrder").value) || 0,

        product_type: productType,

        price_pkr: productPrice,

        version: productVersion || null,

        file_storage_path: fileStoragePath,

        file_name: selectedFile
          ? selectedFile.name
          : (editingProduct?.file_name || null),

        file_size_bytes: selectedFile
          ? selectedFile.size
          : (editingProduct?.file_size_bytes || null),

        is_downloadable: Boolean(fileStoragePath),

        updated_at: new Date().toISOString()

      };


      // 3. INSERT new or UPDATE existing product

      let saveError = null;

      if (isEditing) {

        const { error } = await supabaseClient
          .from("products")
          .update(productRecord)
          .eq("id", editingProduct.id);

        saveError = error;

      } else {

        const { error } = await supabaseClient
          .from("products")
          .insert(productRecord);

        saveError = error;

      }

      if (saveError) {
        throw new Error(saveError.message);
      }


      // 4. Remove old file only after successful replacement

      if (uploadedPath) {

        const oldPath = existingFilePath;

        uploadedPath = null;

        if (oldPath && oldPath !== fileStoragePath) {

          const { error: removeError } = await supabaseClient
            .storage
            .from("digital-products")
            .remove([oldPath]);

          if (removeError) {
            console.warn("Old file cleanup failed:", removeError);
          }

        }

      }


      // 5. Reset form and refresh list

      resetProductEditor();

      setProductMessage(
        isEditing
          ? "Product successfully updated!"
          : "Product successfully saved!",
        "success"
      );

      await loadProducts();

    } catch (error) {

      // Remove newly uploaded file if saving failed

      if (uploadedPath) {

        const { error: cleanupError } = await supabaseClient
          .storage
          .from("digital-products")
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error("New file cleanup failed:", cleanupError);
        }

      }

      setProductMessage(error.message, "error");

    } finally {

      productSubmitButton.disabled = false;

      productSubmitButton.textContent =
        editingProduct ? "Update Product" : "Save Product";

    }

  });

}


// Cancel edit
if (cancelProductEdit) {

  cancelProductEdit.addEventListener("click", () => {

    resetProductEditor();

    setProductMessage("Edit cancelled.");

  });

}



// ==========================================
// SAVE PRODUCT AND UPLOAD FILE
// ==========================================

if (productForm) {

  productForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    let uploadedPath = null;

    const productName = document
      .getElementById("productName").value.trim();

    const productType = document
      .getElementById("productType").value;

    const productPrice = Number(
      document.getElementById("productPrice").value
    );

    const productVersion = document
      .getElementById("productVersion").value.trim();

    const selectedFile = document
      .getElementById("productFile").files[0];

    const fileRequiredTypes = [
      "offline_software",
      "game",
      "application"
    ];

    const allowedExtensions = [
      ".zip", ".exe", ".msi", ".apk", ".7z", ".rar"
    ];

    if (!productName) {
      setProductMessage("Product name enter karein.", "error");
      return;
    }

    if (!Number.isFinite(productPrice) || productPrice < 0) {
      setProductMessage("Valid price enter karein.", "error");
      return;
    }

    if (fileRequiredTypes.includes(productType) && !selectedFile) {
      setProductMessage(
        "Software, Game aur Application ke liye file select karna zaroori hai.",
        "error"
      );
      return;
    }

    if (selectedFile) {

      const extension = selectedFile.name
        .toLowerCase()
        .slice(selectedFile.name.lastIndexOf("."));

      if (!allowedExtensions.includes(extension)) {
        setProductMessage(
          "Ye file format allowed nahi hai.",
          "error"
        );
        return;
      }

    }

    productSubmitButton.disabled = true;
    productSubmitButton.textContent = "Saving Product...";

    setProductMessage("Product process ho raha hai...");

    try {

      // 1. Upload software file to private bucket

      if (selectedFile) {

        const safeFileName = selectedFile.name
          .replace(/[^a-zA-Z0-9._-]/g, "_");

        uploadedPath =
          "products/" +
          Date.now() +
          "-" +
          Math.random().toString(36).slice(2, 9) +
          "-" +
          safeFileName;

        const { error: uploadError } = await supabaseClient
          .storage
          .from("digital-products")
          .upload(uploadedPath, selectedFile, {
            cacheControl: "3600",
            contentType:
              selectedFile.type || "application/octet-stream",
            upsert: false
          });

        if (uploadError) {
          throw new Error(
            "File upload failed: " + uploadError.message
          );
        }

      }


      // 2. Prepare product details

      const productRecord = {

        name: productName,

        slug: createProductSlug(productName),

        description:
          document.getElementById("productDescription").value.trim() || null,

        short_description:
          document.getElementById("productShortDescription").value.trim() || null,

        image_url:
          document.getElementById("productImage").value.trim() || null,

        status:
          document.getElementById("productStatus").value,

        is_published:
          document.getElementById("productPublished").checked,

        sort_order:
          Number(document.getElementById("productSortOrder").value) || 0,

        product_type: productType,

        price_pkr: productPrice,

        version: productVersion || null,

        file_storage_path: uploadedPath,

        file_name: selectedFile ? selectedFile.name : null,

        file_size_bytes: selectedFile ? selectedFile.size : null,

        is_downloadable: Boolean(selectedFile)

      };


      // 3. Save product in database

      const { error: insertError } = await supabaseClient
        .from("products")
        .insert(productRecord);

      if (insertError) {
        throw new Error(
          "Product save failed: " + insertError.message
        );
      }


      // 4. Success

      setProductMessage(
        "Product successfully saved!",
        "success"
      );

      productForm.reset();

      await loadProducts();

    } catch (error) {

      // Remove uploaded file if database save failed

      if (uploadedPath) {

        const { error: cleanupError } = await supabaseClient
          .storage
          .from("digital-products")
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error("File cleanup failed:", cleanupError);
        }

      }

      setProductMessage(error.message, "error");

    } finally {

      productSubmitButton.disabled = false;
      productSubmitButton.textContent = "Save Product";

    }

  });

}


// ==========================================
// MS ENTERPRISES - ORDERS MANAGEMENT
// ==========================================

const ordersContent = document.getElementById("ordersContent");
const refreshOrdersButton = document.getElementById(
  "refreshOrdersButton"
);


// Load orders from Supabase
async function loadOrders() {

  if (!ordersContent) return;

  ordersContent.textContent = "Loading customer orders...";

  const { data, error } = await supabaseClient
    .from("digital_orders")
    .select(`
      id,
      order_number,
      product_id,
      customer_name,
      customer_email,
      customer_phone,
      amount_pkr,
      currency,
      payment_status,
      payment_method,
      payment_reference,
      payment_proof_path,
      created_at,
      paid_at
    `)
    .order("created_at", { ascending: false });

  if (error) {
    ordersContent.textContent =
      "Orders loading failed: " + error.message;
    return;
  }

  ordersContent.replaceChildren();

  if (!data || data.length === 0) {
    ordersContent.textContent =
      "No customer orders received yet. New customer orders will appear here once a product is published and checkout is enabled.";
    return;
  }

  data.forEach(order => {

    const card = document.createElement("div");
    card.className = "order-card";

    const heading = document.createElement("h3");
    heading.textContent =
      "Order: " + (order.order_number || order.id.slice(0, 8));

    const customer = document.createElement("p");
    customer.textContent =
      "Customer: " + (order.customer_name || "Not provided");

    const email = document.createElement("p");
    email.textContent =
      "Email: " + order.customer_email;

    const phone = document.createElement("p");
    phone.textContent =
      "Phone: " + (order.customer_phone || "Not provided");

    const amount = document.createElement("p");
    amount.textContent =
      "Amount: Rs. " +
      Number(order.amount_pkr).toLocaleString("en-PK");

    const method = document.createElement("p");
    method.textContent =
      "Payment Method: " + (order.payment_method || "Not specified");

    const reference = document.createElement("p");
    reference.textContent =
      "Transaction Reference: " +
      (order.payment_reference || "Not provided");

    const status = document.createElement("p");
    status.className = "order-status";
    status.textContent =
      "Payment Status: " + order.payment_status.toUpperCase();

    const date = document.createElement("p");
    date.textContent =
      "Order Date: " +
      new Date(order.created_at).toLocaleString("en-PK");

    card.append(
      heading,
      customer,
      email,
      phone,
      amount,
      method,
      reference,
      status,
      date
    );


    // View private payment proof
    if (order.payment_proof_path) {

      const proofButton = document.createElement("button");
      proofButton.type = "button";
      proofButton.textContent = "View Payment Proof";

      proofButton.addEventListener("click", async () => {

        const proofTab = window.open("about:blank", "_blank");

        if (!proofTab) {
          alert("Please allow pop-ups to view the payment proof.");
          return;
        }

        proofTab.opener = null;

        proofTab.document.title = "Loading payment proof...";

        const { data: signedData, error: signedError } =
          await supabaseClient
            .storage
            .from("payment-proofs")
            .createSignedUrl(order.payment_proof_path, 60);

        if (signedError || !signedData?.signedUrl) {
          proofTab.close();
          alert(
            "Payment proof open nahi ho saka: " +
            (signedError?.message || "Unknown error")
          );
          return;
        }

        proofTab.location.href = signedData.signedUrl;

      });

      card.appendChild(proofButton);

    } else {

      const noProof = document.createElement("p");
      noProof.textContent = "Payment proof: Not submitted";
      card.appendChild(noProof);

    }


    // Manual payment verification actions
    if (order.payment_status === "pending") {

      const actions = document.createElement("div");
      actions.className = "order-actions";

      const approveButton = document.createElement("button");
      approveButton.type = "button";
      approveButton.textContent = "Mark as Paid";

      approveButton.addEventListener("click", async () => {

        const confirmed = window.confirm(
          "Kya aapne apne NayaPay/bank account mein actual payment verify kar li hai?"
        );

        if (!confirmed) return;

        approveButton.disabled = true;

        const now = new Date().toISOString();

        const { error: updateError } = await supabaseClient
          .from("digital_orders")
          .update({
            payment_status: "paid",
            paid_at: now,
            updated_at: now
          })
          .eq("id", order.id);

        if (updateError) {
          alert("Order update failed: " + updateError.message);
          approveButton.disabled = false;
          return;
        }

        alert("Order payment marked as PAID.");
        await loadOrders();

      });


      const rejectButton = document.createElement("button");
      rejectButton.type = "button";
      rejectButton.textContent = "Mark as Failed";

      rejectButton.addEventListener("click", async () => {

        const confirmed = window.confirm(
          "Kya aap is payment ko failed mark karna chahte hain?"
        );

        if (!confirmed) return;

        rejectButton.disabled = true;

        const { error: updateError } = await supabaseClient
          .from("digital_orders")
          .update({
            payment_status: "failed",
            updated_at: new Date().toISOString()
          })
          .eq("id", order.id);

        if (updateError) {
          alert("Order update failed: " + updateError.message);
          rejectButton.disabled = false;
          return;
        }

        alert("Order marked as FAILED.");
        await loadOrders();

      });

      actions.append(approveButton, rejectButton);
      card.appendChild(actions);

    }

    ordersContent.appendChild(card);

  });

}


// Refresh Orders button
if (refreshOrdersButton) {
  refreshOrdersButton.addEventListener("click", loadOrders);
}


/* ==========================================
   MS ENTERPRISES - THEME CUSTOMIZER
========================================== */

const themePrimary = document.getElementById("themePrimary");
const themeAccent = document.getElementById("themeAccent");
const themeBackground = document.getElementById("themeBackground");
const themeText = document.getElementById("themeText");

const themePreview = document.getElementById("themePreview");
const themeMessage = document.getElementById("themeSettingsMessage");

const previewThemeButton = document.getElementById("previewThemeButton");
const saveThemeButton = document.getElementById("saveThemeButton");
const resetThemeButton = document.getElementById("resetThemeButton");

const defaultTheme = {
  primary: "#002B60",
  accent: "#20C6C8",
  background: "#FFFFFF",
  text: "#172033"
};


// ==========================================
// GET SELECTED COLORS
// ==========================================

function getSelectedTheme() {

  return {
    primary: themePrimary.value,
    accent: themeAccent.value,
    background: themeBackground.value,
    text: themeText.value
  };

}


// ==========================================
// SHOW MESSAGE
// ==========================================

function showThemeMessage(message, type = "info") {

  if (!themeMessage) return;

  themeMessage.textContent = message;

  themeMessage.style.color =
    type === "error" ? "#dc2626" :
    type === "success" ? "#15803d" : "#555";

}


// ==========================================
// UPDATE LIVE PREVIEW
// ==========================================

function updateThemePreview() {

  if (!themePreview) return;

  const theme = getSelectedTheme();

  const header = themePreview.querySelector(
    ".theme-preview-header"
  );

  const content = themePreview.querySelector(
    ".theme-preview-content"
  );

  const footer = themePreview.querySelector(
    ".theme-preview-footer"
  );

  const previewButton = document.getElementById(
    "themePreviewButton"
  );

  themePreview.style.backgroundColor = theme.background;
  themePreview.style.color = theme.text;

  if (header) {
    header.style.backgroundColor = theme.primary;
    header.style.color = "#FFFFFF";
  }

  if (content) {
    content.style.backgroundColor = theme.background;
    content.style.color = theme.text;

    const span = content.querySelector("span");

    if (span) {
      span.style.color = theme.accent;
    }
  }

  if (previewButton) {
    previewButton.style.backgroundColor = theme.accent;
    previewButton.style.color = theme.primary;
  }

  if (footer) {
    footer.style.backgroundColor = theme.primary;
    footer.style.color = "#FFFFFF";
  }

}


// ==========================================
// SET COLOR PICKERS
// ==========================================

function setThemeInputs(theme) {

  themePrimary.value = theme.primary;
  themeAccent.value = theme.accent;
  themeBackground.value = theme.background;
  themeText.value = theme.text;

  updateThemePreview();

}


// ==========================================
// LOAD THEME FROM SUPABASE
// ==========================================

async function loadThemeSettings() {

  if (
    !themePrimary ||
    !themeAccent ||
    !themeBackground ||
    !themeText
  ) {
    return;
  }

  showThemeMessage("Loading saved theme...");

  const { data, error } = await supabaseClient
    .from("website_theme_settings")
    .select(`
      primary_color,
      accent_color,
      background_color,
      text_color
    `)
    .eq("id", 1)
    .maybeSingle();

  if (error) {

    showThemeMessage(
      "Theme load failed: " + error.message,
      "error"
    );

    return;

  }

  if (!data) {

    showThemeMessage(
      "Default theme is ready."
    );

    setThemeInputs(defaultTheme);
    return;

  }

  setThemeInputs({
    primary: data.primary_color,
    accent: data.accent_color,
    background: data.background_color,
    text: data.text_color
  });

  showThemeMessage(
    "Saved website theme loaded successfully.",
    "success"
  );

}


// ==========================================
// LIVE PREVIEW EVENTS
// ==========================================

[
  themePrimary,
  themeAccent,
  themeBackground,
  themeText
].forEach(input => {

  if (input) {
    input.addEventListener("input", updateThemePreview);
  }

});


// Preview button
if (previewThemeButton) {

  previewThemeButton.addEventListener("click", () => {

    updateThemePreview();

    showThemeMessage(
      "Preview updated. Save Theme to apply your selection.",
      "success"
    );

  });

}


// ==========================================
// READY-MADE COLOR PRESETS
// ==========================================

const themePresets = {

  "navy-turquoise": {
    primary: "#002B60",
    accent: "#20C6C8",
    background: "#FFFFFF",
    text: "#172033"
  },

  "blue-purple": {
    primary: "#263B80",
    accent: "#9370DB",
    background: "#FFFFFF",
    text: "#172033"
  },

  "black-gold": {
    primary: "#171717",
    accent: "#D4AF37",
    background: "#FFFFFF",
    text: "#222222"
  },

  "green-white": {
    primary: "#14532D",
    accent: "#2BB673",
    background: "#FFFFFF",
    text: "#172033"
  }

};

document.querySelectorAll("[data-theme-preset]").forEach(button => {

  button.addEventListener("click", () => {

    const presetName = button.dataset.themePreset;
    const preset = themePresets[presetName];

    if (!preset) return;

    setThemeInputs(preset);

    showThemeMessage(
      "Preset selected. Click Save Theme to save it."
    );

  });

});


// ==========================================
// SAVE THEME TO SUPABASE
// ==========================================

if (saveThemeButton) {

  saveThemeButton.addEventListener("click", async () => {

    const theme = getSelectedTheme();

    saveThemeButton.disabled = true;
    saveThemeButton.textContent = "Saving Theme...";

    try {

      const { data, error } = await supabaseClient
        .from("website_theme_settings")
        .update({
          primary_color: theme.primary,
          accent_color: theme.accent,
          background_color: theme.background,
          text_color: theme.text,
          updated_at: new Date().toISOString()
        })
        .eq("id", 1)
        .select("id")
        .single();

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error("Theme save could not be confirmed.");
      }

      showThemeMessage(
        "Your theme has been saved successfully!",
        "success"
      );

    } catch (error) {

      console.error("Theme Save Error:", error);

      showThemeMessage(
        "Theme save failed: " + error.message,
        "error"
      );

    } finally {

      saveThemeButton.disabled = false;
      saveThemeButton.textContent = "Save Theme";

    }

  });

}


// ==========================================
// RESET TO DEFAULT THEME
// ==========================================

if (resetThemeButton) {

  resetThemeButton.addEventListener("click", async () => {

    const confirmed = window.confirm(
      "Kya aap website ke colors default theme par reset karna chahte hain?"
    );

    if (!confirmed) return;

    setThemeInputs(defaultTheme);

    saveThemeButton?.click();

  });

}


// Initial preview
if (themePreview) {
  updateThemePreview();
}


/* ==========================================
   MS ENTERPRISES - TESTIMONIAL MANAGEMENT
========================================== */

const testimonialForm = document.getElementById("testimonialForm");
const testimonialsList = document.getElementById("testimonialsList");
const testimonialMessage = document.getElementById("testimonialMessage");

const testimonialFormTitle =
  document.getElementById("testimonialFormTitle");

const testimonialSubmitButton =
  document.getElementById("testimonialSubmitButton");

const cancelTestimonialEdit =
  document.getElementById("cancelTestimonialEdit");

let editingTestimonialId = null;


// Show testimonial messages
function showTestimonialMessage(message, type = "info") {

  if (!testimonialMessage) return;

  testimonialMessage.textContent = message;

  testimonialMessage.style.color =
    type === "error" ? "#dc2626" :
    type === "success" ? "#15803d" : "#555";

}


// Reset testimonial form
function resetTestimonialForm() {

  editingTestimonialId = null;

  testimonialForm.reset();

  document.getElementById("testimonialRating").value = "5";

  document.getElementById("testimonialSortOrder").value = "0";

  testimonialFormTitle.textContent = "Add Customer Testimonial";

  testimonialSubmitButton.textContent = "Save Testimonial";

  cancelTestimonialEdit.hidden = true;

}


// Validate customer photo URL
function validateTestimonialPhoto(value) {

  if (!value) return null;

  let url;

  try {
    url = new URL(value);
  } catch {
    throw new Error("Please enter a valid customer photo URL.");
  }

  if (!["https:", "http:"].includes(url.protocol)) {
    throw new Error("Customer photo must use HTTP or HTTPS.");
  }

  return url.href;

}


// ==========================================
// LOAD TESTIMONIALS
// ==========================================

async function loadTestimonials() {

  if (!testimonialsList) return;

  testimonialsList.textContent = "Loading testimonials...";

  const { data, error } = await supabaseClient
    .from("testimonials")
    .select(`
      id,
      customer_name,
      company_name,
      designation,
      customer_photo_url,
      review,
      rating,
      sort_order,
      is_published,
      created_at
    `)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {

    testimonialsList.textContent =
      "Testimonials loading failed: " + error.message;

    return;

  }

  testimonialsList.replaceChildren();

  if (!data || data.length === 0) {

    testimonialsList.textContent =
      "No testimonials added yet.";

    return;

  }

  data.forEach(item => {

    const card = document.createElement("div");

    card.className = "product-row testimonial-admin-card";

    // Customer photo

    if (item.customer_photo_url) {

      const photo = document.createElement("img");

      photo.src = item.customer_photo_url;
      photo.alt = item.customer_name;
      photo.loading = "lazy";

      photo.className = "testimonial-admin-photo";

      photo.onerror = () => {
        photo.remove();
      };

      card.appendChild(photo);

    }

    // Customer name

    const name = document.createElement("h4");

    name.textContent = item.customer_name;

    // Company and designation

    const company = document.createElement("p");

    company.textContent =
      [item.designation, item.company_name]
        .filter(Boolean)
        .join(" • ") || "No company information";

    // Rating

    const rating = document.createElement("p");

    rating.textContent =
      "Rating: " + "★".repeat(Number(item.rating)) +
      "☆".repeat(5 - Number(item.rating));

    rating.className = "testimonial-admin-rating";

    // Review

    const review = document.createElement("p");

    review.textContent = item.review;

    // Publish status

    const status = document.createElement("p");

    status.textContent =
      item.is_published ? "Published on Website" : "Unpublished";

    status.style.color =
      item.is_published ? "#15803d" : "#b45309";

    card.append(name, company, rating, review, status);

    // Action buttons

    const actions = document.createElement("div");

    actions.className = "product-actions";


    // Edit

    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.textContent = "Edit";

    editButton.addEventListener("click", () => {

      editingTestimonialId = item.id;

      document.getElementById("testimonialCustomerName").value =
        item.customer_name || "";

      document.getElementById("testimonialCompany").value =
        item.company_name || "";

      document.getElementById("testimonialDesignation").value =
        item.designation || "";

      document.getElementById("testimonialPhoto").value =
        item.customer_photo_url || "";

      document.getElementById("testimonialRating").value =
        String(item.rating || 5);

      document.getElementById("testimonialReview").value =
        item.review || "";

      document.getElementById("testimonialSortOrder").value =
        item.sort_order ?? 0;

      document.getElementById("testimonialPublished").checked =
        Boolean(item.is_published);

      testimonialFormTitle.textContent =
        "Edit Customer Testimonial";

      testimonialSubmitButton.textContent =
        "Update Testimonial";

      cancelTestimonialEdit.hidden = false;

      testimonialForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

    });


    // Publish / Unpublish

    const publishButton = document.createElement("button");

    publishButton.type = "button";

    publishButton.textContent =
      item.is_published ? "Unpublish" : "Publish";

    publishButton.addEventListener("click", async () => {

      const newStatus = !item.is_published;

      publishButton.disabled = true;

      const { error: updateError } = await supabaseClient
        .from("testimonials")
        .update({
          is_published: newStatus
        })
        .eq("id", item.id);

      if (updateError) {

        alert("Publish update failed: " + updateError.message);

        publishButton.disabled = false;

        return;

      }

      showTestimonialMessage(
        newStatus
          ? "Testimonial published successfully."
          : "Testimonial unpublished successfully.",
        "success"
      );

      await loadTestimonials();

    });


    // Delete

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", async () => {

      const confirmed = window.confirm(
        "Kya aap " + item.customer_name +
        " ka testimonial permanently delete karna chahte hain?"
      );

      if (!confirmed) return;

      deleteButton.disabled = true;

      const { error: deleteError } = await supabaseClient
        .from("testimonials")
        .delete()
        .eq("id", item.id);

      if (deleteError) {

        alert("Delete failed: " + deleteError.message);

        deleteButton.disabled = false;

        return;

      }

      showTestimonialMessage(
        "Testimonial deleted successfully.",
        "success"
      );

      await loadTestimonials();

    });


    actions.append(editButton, publishButton, deleteButton);

    card.appendChild(actions);

    testimonialsList.appendChild(card);

  });

}


// ==========================================
// SAVE / UPDATE TESTIMONIAL
// ==========================================

if (testimonialForm) {

  testimonialForm.addEventListener("submit", async event => {

    event.preventDefault();

    testimonialSubmitButton.disabled = true;

    testimonialSubmitButton.textContent =
      editingTestimonialId
        ? "Updating Testimonial..."
        : "Saving Testimonial...";

    try {

      const customerName = document
        .getElementById("testimonialCustomerName")
        .value.trim();

      const review = document
        .getElementById("testimonialReview")
        .value.trim();

      const companyName = document
        .getElementById("testimonialCompany")
        .value.trim();

      const designation = document
        .getElementById("testimonialDesignation")
        .value.trim();

      const photoInput = document
        .getElementById("testimonialPhoto")
        .value.trim();

      const rating = Number(
        document.getElementById("testimonialRating").value
      );

      const sortOrder = Number(
        document.getElementById("testimonialSortOrder").value
      );

      const isPublished = document
        .getElementById("testimonialPublished")
        .checked;

      if (customerName.length < 2) {
        throw new Error("Valid customer name enter karein.");
      }

      if (!review) {
        throw new Error("Customer review enter karein.");
      }

      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new Error("Rating 1 se 5 stars ke darmiyan honi chahiye.");
      }

      if (!Number.isInteger(sortOrder) || sortOrder < 0) {
        throw new Error("Valid display order enter karein.");
      }

      const photoUrl = validateTestimonialPhoto(photoInput);

      const record = {

        customer_name: customerName,

        company_name: companyName || null,

        designation: designation || null,

        customer_photo_url: photoUrl,

        review: review,

        rating: rating,

        sort_order: sortOrder,

        is_published: isPublished

      };

      let error;

      if (editingTestimonialId) {

        const result = await supabaseClient
          .from("testimonials")
          .update(record)
          .eq("id", editingTestimonialId)
          .select("id")
          .single();

        error = result.error;

      } else {

        const result = await supabaseClient
          .from("testimonials")
          .insert(record)
          .select("id")
          .single();

        error = result.error;

      }

      if (error) {
        throw error;
      }

      resetTestimonialForm();

      showTestimonialMessage(
        editingTestimonialId
          ? "Testimonial updated successfully."
          : "Testimonial added successfully.",
        "success"
      );

      await loadTestimonials();

    } catch (error) {

      console.error("Testimonial Save Error:", error);

      showTestimonialMessage(
        error.message || "Unable to save testimonial.",
        "error"
      );

    } finally {

      testimonialSubmitButton.disabled = false;

      testimonialSubmitButton.textContent =
        editingTestimonialId
          ? "Update Testimonial"
          : "Save Testimonial";

    }

  });

}


// Cancel editing

if (cancelTestimonialEdit) {

  cancelTestimonialEdit.addEventListener("click", () => {

    resetTestimonialForm();

    showTestimonialMessage("Editing cancelled.");

  });

}


/* ==========================================
   MS ENTERPRISES - CLIENTS & PARTNERS
   LOGO UPLOAD / EDIT / DELETE / PUBLISH
========================================== */

const partnerForm = document.getElementById("partnerForm");
const partnersContent = document.getElementById("partnersContent");
const partnerMessage = document.getElementById("partnerFormMessage");
const partnerLogoInput = document.getElementById("partnerLogo");
const partnerLogoPreview = document.getElementById("partnerLogoPreview");

let editingPartnerId = null;
let editingPartnerLogoUrl = null;

function showPartnerMessage(message, type = "info") {
  if (!partnerMessage) return;

  partnerMessage.textContent = message;
  partnerMessage.style.color =
    type === "error" ? "#dc2626" :
    type === "success" ? "#15803d" : "#555";
}

function resetPartnerForm() {
  editingPartnerId = null;
  editingPartnerLogoUrl = null;

  partnerForm.reset();

  document.getElementById("partnerFormTitle").textContent =
    "Add New Client";

  document.getElementById("savePartnerBtn").textContent =
    "Save Client";

  document.getElementById("cancelPartnerEdit").style.display =
    "none";

  partnerLogoPreview.replaceChildren();
}

function getPartnerStoragePath(url) {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const marker = "/storage/v1/object/public/client-logos/";
    const index = parsed.pathname.indexOf(marker);

    if (index === -1) return null;

    return decodeURIComponent(
      parsed.pathname.slice(index + marker.length)
    );
  } catch {
    return null;
  }
}

// Preview selected logo
if (partnerLogoInput) {
  partnerLogoInput.addEventListener("change", () => {
    partnerLogoPreview.replaceChildren();

    const file = partnerLogoInput.files[0];
    if (!file) return;

    const image = document.createElement("img");
    image.src = URL.createObjectURL(file);
    image.alt = "Selected client logo";
    image.style.maxWidth = "150px";
    image.style.maxHeight = "100px";
    image.style.objectFit = "contain";

    partnerLogoPreview.appendChild(image);
  });
}

// Load clients
async function loadPartners() {
  if (!partnersContent) return;

  partnersContent.textContent = "Loading clients...";

  const { data, error } = await supabaseClient
    .from("partners")
    .select("id, name, logo_url, website_url, is_active, sort_order")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    partnersContent.textContent =
      "Clients loading failed: " + error.message;
    return;
  }

  partnersContent.replaceChildren();

  if (!data || data.length === 0) {
    partnersContent.textContent = "No clients added yet.";
    return;
  }

  data.forEach(partner => {
    const card = document.createElement("div");
    card.className = "product-row partner-admin-card";

    if (partner.logo_url) {
      const logo = document.createElement("img");
      logo.src = partner.logo_url;
      logo.alt = partner.name + " logo";
      logo.style.maxWidth = "130px";
      logo.style.maxHeight = "90px";
      logo.style.objectFit = "contain";
      logo.loading = "lazy";
      card.appendChild(logo);
    }

    const heading = document.createElement("h4");
    heading.textContent = partner.name;

    const website = document.createElement("p");
    website.textContent =
      partner.website_url || "No website provided";

    const status = document.createElement("p");
    status.textContent =
      partner.is_active ? "Published" : "Unpublished";

    card.append(heading, website, status);

    const actions = document.createElement("div");
    actions.className = "product-actions";

    // Edit
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";

    editButton.addEventListener("click", () => {
      editingPartnerId = partner.id;
      editingPartnerLogoUrl = partner.logo_url;

      document.getElementById("partnerName").value =
        partner.name || "";

      document.getElementById("partnerWebsite").value =
        partner.website_url || "";

      document.getElementById("partnerSortOrder").value =
        partner.sort_order ?? 0;

      document.getElementById("partnerActive").checked =
        Boolean(partner.is_active);

      partnerLogoInput.value = "";
      partnerLogoPreview.replaceChildren();

      if (partner.logo_url) {
        const image = document.createElement("img");
        image.src = partner.logo_url;
        image.alt = "Current client logo";
        image.style.maxWidth = "150px";
        image.style.maxHeight = "100px";
        image.style.objectFit = "contain";
        partnerLogoPreview.appendChild(image);
      }

      document.getElementById("partnerFormTitle").textContent =
        "Edit Client";

      document.getElementById("savePartnerBtn").textContent =
        "Update Client";

      document.getElementById("cancelPartnerEdit").style.display =
        "inline-block";

      partnerForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });

    // Publish / Unpublish
    const publishButton = document.createElement("button");
    publishButton.type = "button";
    publishButton.textContent =
      partner.is_active ? "Unpublish" : "Publish";

    publishButton.addEventListener("click", async () => {
      publishButton.disabled = true;

      const { error: updateError } = await supabaseClient
        .from("partners")
        .update({ is_active: !partner.is_active })
        .eq("id", partner.id);

      if (updateError) {
        alert("Status update failed: " + updateError.message);
        publishButton.disabled = false;
        return;
      }

      showPartnerMessage("Client status updated.", "success");
      await loadPartners();
    });

    // Delete
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", async () => {
      const confirmed = window.confirm(
        "Kya aap '" + partner.name +
        "' ko permanently delete karna chahte hain?"
      );

      if (!confirmed) return;

      deleteButton.disabled = true;

      const { error: deleteError } = await supabaseClient
        .from("partners")
        .delete()
        .eq("id", partner.id);

      if (deleteError) {
        alert("Client delete failed: " + deleteError.message);
        deleteButton.disabled = false;
        return;
      }

      const oldPath = getPartnerStoragePath(partner.logo_url);

      if (oldPath) {
        const { error: storageError } = await supabaseClient
          .storage
          .from("client-logos")
          .remove([oldPath]);

        if (storageError) {
          console.warn("Logo cleanup failed:", storageError);
        }
      }

      showPartnerMessage("Client deleted successfully.", "success");
      await loadPartners();
    });

    actions.append(editButton, publishButton, deleteButton);
    card.appendChild(actions);
    partnersContent.appendChild(card);
  });
}

// Save / Update client
if (partnerForm) {
  partnerForm.addEventListener("submit", async event => {
    event.preventDefault();

    const saveButton = document.getElementById("savePartnerBtn");

    const name = document.getElementById("partnerName").value.trim();
    const website = document.getElementById("partnerWebsite").value.trim();
    const sortOrder = Number(
      document.getElementById("partnerSortOrder").value
    );

    const isActive =
      document.getElementById("partnerActive").checked;

    const selectedLogo = partnerLogoInput.files[0];

    let uploadedPath = null;

    if (name.length < 2) {
      showPartnerMessage("Valid client name enter karein.", "error");
      return;
    }

    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      showPartnerMessage("Valid display order enter karein.", "error");
      return;
    }

    if (website) {
      try {
        const parsed = new URL(website);
        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw new Error();
        }
      } catch {
        showPartnerMessage("Valid website URL enter karein.", "error");
        return;
      }
    }

    if (!editingPartnerId && !selectedLogo) {
      showPartnerMessage("New client ka logo select karein.", "error");
      return;
    }

    if (selectedLogo) {
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
      ];

      if (!allowedTypes.includes(selectedLogo.type)) {
        showPartnerMessage(
          "Sirf JPG, PNG aur WEBP logos allowed hain.",
          "error"
        );
        return;
      }

      if (selectedLogo.size > 5 * 1024 * 1024) {
        showPartnerMessage(
          "Logo ka size 5 MB se kam hona chahiye.",
          "error"
        );
        return;
      }
    }

    saveButton.disabled = true;
    saveButton.textContent = "Please wait...";

    try {
      let logoUrl = editingPartnerLogoUrl;

      // Upload new or replacement logo
      if (selectedLogo) {
        const extension = selectedLogo.type === "image/jpeg"
          ? "jpg"
          : selectedLogo.type === "image/png"
            ? "png"
            : "webp";

        uploadedPath =
          "clients/" +
          Date.now() +
          "-" +
          Math.random().toString(36).slice(2, 10) +
          "." + extension;

        const { error: uploadError } = await supabaseClient
          .storage
          .from("client-logos")
          .upload(uploadedPath, selectedLogo, {
            cacheControl: "3600",
            contentType: selectedLogo.type,
            upsert: false
          });

        if (uploadError) throw uploadError;

        const { data: publicData } = supabaseClient
          .storage
          .from("client-logos")
          .getPublicUrl(uploadedPath);

        logoUrl = publicData.publicUrl;
      }

      const record = {
        name,
        logo_url: logoUrl,
        website_url: website || null,
        is_active: isActive,
        sort_order: sortOrder
      };

      let saveError = null;

      if (editingPartnerId) {
        const result = await supabaseClient
          .from("partners")
          .update(record)
          .eq("id", editingPartnerId);

        saveError = result.error;
      } else {
        const result = await supabaseClient
          .from("partners")
          .insert(record);

        saveError = result.error;
      }

      if (saveError) throw saveError;

      // Remove old logo only after successful database save
      if (uploadedPath && editingPartnerLogoUrl) {
        const oldPath = getPartnerStoragePath(editingPartnerLogoUrl);

        if (oldPath) {
          const { error: cleanupError } = await supabaseClient
            .storage
            .from("client-logos")
            .remove([oldPath]);

          if (cleanupError) {
            console.warn("Old logo cleanup failed:", cleanupError);
          }
        }
      }

      resetPartnerForm();

      showPartnerMessage(
        "Client successfully saved!",
        "success"
      );

      await loadPartners();

    } catch (error) {
      // Remove newly uploaded logo if database save failed
      if (uploadedPath) {
        await supabaseClient
          .storage
          .from("client-logos")
          .remove([uploadedPath]);
      }

      console.error("Partner Save Error:", error);
      showPartnerMessage(error.message, "error");

    } finally {
      saveButton.disabled = false;
      saveButton.textContent =
        editingPartnerId ? "Update Client" : "Save Client";
    }
  });
}

// Cancel editing
const cancelPartnerEdit =
  document.getElementById("cancelPartnerEdit");

if (cancelPartnerEdit) {
  cancelPartnerEdit.addEventListener("click", () => {
    resetPartnerForm();
    showPartnerMessage("Editing cancelled.");
  });
}


// ==========================================
// MS ENTERPRISES - TEAM MANAGEMENT
// ==========================================

let editingTeamId = null;
let editingTeamPhotoUrl = null;

const teamForm = document.getElementById("teamForm");
const teamPhotoInput = document.getElementById("teamPhoto");
const teamPhotoPreview = document.getElementById("teamPhotoPreview");
const teamContent = document.getElementById("teamContent");

function showTeamMessage(message, type = "") {
  const element = document.getElementById("teamFormMessage");
  if (!element) return;

  element.textContent = message;
  element.style.color =
    type === "error" ? "#dc2626" :
    type === "success" ? "#16a34a" : "";
}

function getTeamStoragePath(photoUrl) {
  if (!photoUrl) return null;

  try {
    const url = new URL(photoUrl);
    const marker = "/storage/v1/object/public/client-logos/";

    const position = url.pathname.indexOf(marker);
    if (position === -1) return null;

    const path = decodeURIComponent(
      url.pathname.slice(position + marker.length)
    );

    return path.startsWith("clients/team-") ? path : null;

  } catch {
    return null;
  }
}

// Reset form
function resetTeamForm() {
  if (teamForm) teamForm.reset();

  editingTeamId = null;
  editingTeamPhotoUrl = null;

  if (teamPhotoPreview) {
    teamPhotoPreview.replaceChildren();
  }

  document.getElementById("teamFormTitle").textContent =
    "Add New Team Member";

  document.getElementById("saveTeamBtn").textContent =
    "Save Team Member";

  document.getElementById("cancelTeamEdit").style.display =
    "none";

  showTeamMessage("");
}

// Load team members
async function loadTeamMembers() {
  if (!teamContent) return;

  teamContent.textContent = "Loading team members...";

  try {
    const { data, error } = await supabaseClient
      .from("team_members")
      .select("id, name, designation, bio, photo_url, is_active, sort_order")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) throw error;

    teamContent.replaceChildren();

    if (!data || data.length === 0) {
      teamContent.textContent = "No team members added yet.";
      return;
    }

    data.forEach(member => {
      const card = document.createElement("div");
      card.className = "product-row";

      if (member.photo_url) {
        const photo = document.createElement("img");
        photo.src = member.photo_url;
        photo.alt = member.name + " profile photo";
        photo.style.width = "110px";
        photo.style.height = "110px";
        photo.style.objectFit = "cover";
        photo.style.borderRadius = "10px";
        photo.loading = "lazy";
        card.appendChild(photo);
      }

      const heading = document.createElement("h4");
      heading.textContent = member.name;

      const designation = document.createElement("p");
      designation.textContent = member.designation;

      const bio = document.createElement("p");
      bio.textContent = member.bio || "";

      const status = document.createElement("p");
      status.textContent =
        member.is_active ? "Published" : "Unpublished";

      card.append(heading, designation, bio, status);

      const actions = document.createElement("div");
      actions.className = "product-actions";

      // EDIT MEMBER
      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.textContent = "Edit";

      editButton.addEventListener("click", () => {
        editingTeamId = member.id;
        editingTeamPhotoUrl = member.photo_url;

        document.getElementById("teamName").value =
          member.name || "";

        document.getElementById("teamDesignation").value =
          member.designation || "";

        document.getElementById("teamBio").value =
          member.bio || "";

        document.getElementById("teamSortOrder").value =
          member.sort_order ?? 0;

        document.getElementById("teamActive").checked =
          Boolean(member.is_active);

        teamPhotoInput.value = "";
        teamPhotoPreview.replaceChildren();

        if (member.photo_url) {
          const image = document.createElement("img");
          image.src = member.photo_url;
          image.alt = "Current team photo";
          image.style.maxWidth = "150px";
          image.style.maxHeight = "150px";
          image.style.objectFit = "cover";
          image.style.borderRadius = "10px";
          teamPhotoPreview.appendChild(image);
        }

        document.getElementById("teamFormTitle").textContent =
          "Edit Team Member";

        document.getElementById("saveTeamBtn").textContent =
          "Update Team Member";

        document.getElementById("cancelTeamEdit").style.display =
          "inline-block";

        teamForm.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      });

      // PUBLISH / UNPUBLISH
      const publishButton = document.createElement("button");
      publishButton.type = "button";
      publishButton.textContent =
        member.is_active ? "Unpublish" : "Publish";

      publishButton.addEventListener("click", async () => {
        publishButton.disabled = true;

        try {
          const { error } = await supabaseClient
            .from("team_members")
            .update({ is_active: !member.is_active })
            .eq("id", member.id);

          if (error) throw error;

          showTeamMessage("Team member status updated.", "success");
          await loadTeamMembers();

        } catch (error) {
          alert("Status update failed: " + error.message);
          publishButton.disabled = false;
        }
      });

      // DELETE MEMBER
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", async () => {
        const confirmed = window.confirm(
          "Kya aap '" + member.name +
          "' ko permanently delete karna chahte hain?"
        );

        if (!confirmed) return;

        deleteButton.disabled = true;

        try {
          const { error } = await supabaseClient
            .from("team_members")
            .delete()
            .eq("id", member.id);

          if (error) throw error;

          const oldPath = getTeamStoragePath(member.photo_url);

          if (oldPath) {
            const { error: storageError } = await supabaseClient
              .storage
              .from("client-logos")
              .remove([oldPath]);

            if (storageError) {
              console.warn("Team photo cleanup failed:", storageError);
            }
          }

          showTeamMessage("Team member deleted successfully.", "success");
          await loadTeamMembers();

        } catch (error) {
          alert("Team member delete failed: " + error.message);
          deleteButton.disabled = false;
        }
      });

      actions.append(editButton, publishButton, deleteButton);
      card.appendChild(actions);
      teamContent.appendChild(card);
    });

  } catch (error) {
    console.error("Team Loading Error:", error);
    teamContent.textContent =
      "Team members loading failed: " + error.message;
  }
}

// SAVE / UPDATE TEAM MEMBER
if (teamForm) {
  teamForm.addEventListener("submit", async event => {
    event.preventDefault();

    const saveButton = document.getElementById("saveTeamBtn");

    const name = document.getElementById("teamName").value.trim();
    const designation = document.getElementById("teamDesignation").value.trim();
    const bio = document.getElementById("teamBio").value.trim();

    const sortOrder = Number(
      document.getElementById("teamSortOrder").value
    );

    const isActive =
      document.getElementById("teamActive").checked;

    const selectedPhoto = teamPhotoInput.files[0];

    let uploadedPath = null;

    if (name.length < 2) {
      showTeamMessage("Valid member name enter karein.", "error");
      return;
    }

    if (designation.length < 2) {
      showTeamMessage("Valid designation enter karein.", "error");
      return;
    }

    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      showTeamMessage("Valid display order enter karein.", "error");
      return;
    }

    if (selectedPhoto) {
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
      ];

      if (!allowedTypes.includes(selectedPhoto.type)) {
        showTeamMessage(
          "Sirf JPG, PNG aur WEBP photos allowed hain.",
          "error"
        );
        return;
      }

      if (selectedPhoto.size > 5 * 1024 * 1024) {
        showTeamMessage(
          "Photo ka size 5 MB se kam hona chahiye.",
          "error"
        );
        return;
      }
    }

    saveButton.disabled = true;
    saveButton.textContent = "Please wait...";

    try {
      let photoUrl = editingTeamPhotoUrl;

      // Upload new or replacement photo
      if (selectedPhoto) {
        const extension = selectedPhoto.type === "image/jpeg"
          ? "jpg"
          : selectedPhoto.type === "image/png"
            ? "png"
            : "webp";

        uploadedPath =
          "clients/team-" +
          Date.now() +
          "-" +
          Math.random().toString(36).slice(2, 10) +
          "." + extension;

        const { error: uploadError } = await supabaseClient
          .storage
          .from("client-logos")
          .upload(uploadedPath, selectedPhoto, {
            cacheControl: "3600",
            contentType: selectedPhoto.type,
            upsert: false
          });

        if (uploadError) throw uploadError;

        const { data: publicData } = supabaseClient
          .storage
          .from("client-logos")
          .getPublicUrl(uploadedPath);

        photoUrl = publicData.publicUrl;
      }

      const record = {
        name,
        designation,
        bio: bio || null,
        photo_url: photoUrl || null,
        is_active: isActive,
        sort_order: sortOrder
      };

      let saveError = null;

      if (editingTeamId) {
        const result = await supabaseClient
          .from("team_members")
          .update(record)
          .eq("id", editingTeamId);

        saveError = result.error;

      } else {
        const result = await supabaseClient
          .from("team_members")
          .insert(record);

        saveError = result.error;
      }

      if (saveError) throw saveError;

      // Remove old photo after successful save
      if (uploadedPath && editingTeamPhotoUrl) {
        const oldPath = getTeamStoragePath(editingTeamPhotoUrl);

        if (oldPath) {
          const { error: cleanupError } = await supabaseClient
            .storage
            .from("client-logos")
            .remove([oldPath]);

          if (cleanupError) {
            console.warn("Old team photo cleanup failed:", cleanupError);
          }
        }
      }

      resetTeamForm();

      showTeamMessage(
        "Team member successfully saved!",
        "success"
      );

      await loadTeamMembers();

    } catch (error) {
      // Remove newly uploaded photo if database save failed
      if (uploadedPath) {
        await supabaseClient
          .storage
          .from("client-logos")
          .remove([uploadedPath]);
      }

      console.error("Team Save Error:", error);
      showTeamMessage(error.message, "error");

    } finally {
      saveButton.disabled = false;
      saveButton.textContent =
        editingTeamId ? "Update Team Member" : "Save Team Member";
    }
  });
}

// CANCEL EDITING
const cancelTeamEdit = document.getElementById("cancelTeamEdit");

if (cancelTeamEdit) {
  cancelTeamEdit.addEventListener("click", () => {
    resetTeamForm();
    showTeamMessage("Editing cancelled.");
  });
}

// Load members whenever Team Management is opened
const teamNavButton = document.querySelector(
  '.admin-nav .nav-item[data-section="team"]'
);

if (teamNavButton) {
  teamNavButton.addEventListener("click", loadTeamMembers);
}
