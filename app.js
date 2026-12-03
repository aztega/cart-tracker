const defaultCarts = [
  { id: 1, status: "in_use", owner: "Kevlvine", location: "Floor 9" },
  { id: 2, status: "spare", owner: "Joseph", location: "Floor 17" },
  { id: 3, status: "vacant", owner: "Junior", location: "Floor 16" },
  { id: 4, status: "vacant", owner: "", location: "Floor 16" },
  { id: 5, status: "in_use", owner: "Ella", location: "Floor 16" },
  { id: 6, status: "vacant", owner: "", location: "Floor 16" }
];

function normalizeCart(cart, documentId){
    const rawStatus = String(cart.status || "").toLowerCase();
    const status = rawStatus === "in use" ? "in_use" : rawStatus;
    return {
        id: Number(cart.id ?? documentId),
        status: ["in_use", "vacant", "spare"].includes(status) ? status : "spare",
        owner: String(cart.owner || ""),
        location: String(cart.location || "")
    };
}

function getInitialCarts(){
    try {
        const saved = localStorage.getItem("carts");
        if(saved){
            const parsed = JSON.parse(saved);
            if(!Array.isArray(parsed)) throw new Error("Saved cart data is not an array.");
            return parsed.map(cart => normalizeCart(cart));
        }
    } catch(error) {
        console.error("Could not read locally saved carts; using the starter carts.", error);
        localDataWarning = true;
        setConnectionStatus("localDataWarning", true);
    }
    return defaultCarts.map(cart => ({...cart}));
}

let carts = [];
let cloudDb;
let cloudReady = false;
let connectionMessageKey = "connecting";
let localDataWarning = false;

let currentLocation = "";
let currentLanguage = localStorage.getItem("language") || "en";

const translations = {
  en: {
    title: "Cart Tracker",
    all: "All",
    inUse: "In use",
    vacant: "Idle",
    spare: "Spare",
    addCart: "Add cart",
    searchPlaceholder: "Search cart, name, location",
    allLocations: "All locations",
    status: "Status",
    assignedTo: "Assigned to",
    location: "Location",
    floorNumberLabel: "Floor number",
    floorNumberPlaceholder: "Select a floor",
    cartNumberLabel: "Cart number",
    cartNumberPlaceholder: "Automatic (next available)",
    invalidCartNumber: "Choose a cart number from 1 to 50.",
    duplicateCartNumber: "That cart number is already in use.",
    cartNumberLimitReached: "No cart numbers are available from 1 to 50.",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    cartNumber: "Cart #",
    floorNumber: "Floor #",
    noCarts: "No carts match.",
    deleteConfirm: "Delete cart #",
    summaryLabel: "Cart totals",
    totalCarts: "Total carts",
    totalInUse: "In use",
    totalIdle: "Idle",
    totalSpare: "Spare",
    connecting: "Connecting to shared cart data...",
    setupRequired: "Firebase setup is needed. See README.MD.",
    cloudError: "Could not connect to shared cart data. Check Firebase setup and Firestore rules.",
    saveError: "Could not save changes. Check your connection and try again.",
    deleteError: "Could not delete the cart. Check your connection and try again.",
    localDataWarning: "Could not read this browser's saved carts; starter carts will be used if the cloud is empty.",
    languageLabel: "한국어",
    languageName: "Switch to Korean"
  },
  ko: {
    title: "카트 추적기",
    all: "전체",
    inUse: "사용 중",
    vacant: "미사용",
    spare: "예비",
    addCart: "카트 추가",
    searchPlaceholder: "카트, 담당자, 위치 검색",
    allLocations: "모든 위치",
    status: "상태",
    assignedTo: "담당자",
    location: "위치",
    floorNumberLabel: "층",
    floorNumberPlaceholder: "층 선택",
    cartNumberLabel: "카트 번호",
    cartNumberPlaceholder: "자동 지정 (사용 가능한 다음 번호)",
    invalidCartNumber: "카트 번호는 1부터 50까지 선택하세요.",
    duplicateCartNumber: "이미 사용 중인 카트 번호입니다.",
    cartNumberLimitReached: "1부터 50까지 사용할 수 있는 카트 번호가 없습니다.",
    save: "저장",
    cancel: "취소",
    delete: "삭제",
    cartNumber: "카트 번호:",
    floorNumber: "층:",
    noCarts: "일치하는 카트가 없습니다.",
    deleteConfirm: "카트 번호를 삭제하시겠습니까:",
    summaryLabel: "카트 현황",
    totalCarts: "전체 카트",
    totalInUse: "사용 중",
    totalIdle: "미사용",
    totalSpare: "예비",
    connecting: "공유 카트 데이터에 연결 중...",
    setupRequired: "Firebase 설정이 필요합니다. README.MD를 확인하세요.",
    cloudError: "공유 데이터에 연결할 수 없습니다. Firebase 설정과 Firestore 규칙을 확인하세요.",
    saveError: "변경 사항을 저장할 수 없습니다. 연결을 확인하고 다시 시도하세요.",
    deleteError: "카트를 삭제할 수 없습니다. 연결을 확인하고 다시 시도하세요.",
    localDataWarning: "이 브라우저의 저장된 카트를 읽지 못했습니다. 클라우드가 비어 있으면 기본 카트를 사용합니다.",
    languageLabel: "English",
    languageName: "영어로 전환"
  }
};

function t(key){
    return translations[currentLanguage][key];
}

function floorOptionLabel(floor){
    return currentLanguage === "ko" ? `${floor}층` : `Floor ${floor}`;
}

function populateEditorOptions(){
    const cartNumberInput = document.getElementById("cartNumberInput");
    for(let number = 1; number <= 50; number++){
        const option = document.createElement("option");
        option.value = String(number);
        option.textContent = String(number);
        cartNumberInput.append(option);
    }

    const floorInput = document.getElementById("locationInput");
    for(let floor = 8; floor <= 28; floor++){
        const option = document.createElement("option");
        option.value = `Floor ${floor}`;
        option.dataset.floor = String(floor);
        option.textContent = floorOptionLabel(floor);
        floorInput.append(option);
    }
}

function setConnectionStatus(key, isError = false){
    connectionMessageKey = key;
    const status = document.getElementById("connectionStatus");
    status.textContent = key === "connected" ? "" : t(key);
    status.classList.toggle("error", isError);
}

function applyTranslations(){
    document.documentElement.lang = currentLanguage;
    document.querySelectorAll("[data-i18n]").forEach(function(element){
        const key = element.dataset.i18n;
        if(element.tagName === "TITLE") element.textContent = t(key);
        else element.textContent = t(key);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function(element){
        element.placeholder = t(element.dataset.i18nPlaceholder);
    });
    document.querySelectorAll("[data-floor]").forEach(function(option){
        option.textContent = floorOptionLabel(Number(option.dataset.floor));
    });
    const languageBtn = document.getElementById("languageBtn");
    languageBtn.textContent = t("languageLabel");
    languageBtn.setAttribute("aria-label", t("languageName"));
    document.getElementById("summary").setAttribute("aria-label", t("summaryLabel"));
    setConnectionStatus(connectionMessageKey, connectionMessageKey !== "connected");
}

function statusLabel(status){
    if(status === "in_use") return t("inUse");
    if(status === "vacant") return t("vacant");
    if(status === "spare") return t("spare");
    return status;
}

const searchInput = document.getElementById('searchInput');
const locationSelect = document.getElementById('locationSelect');

let currentFilter = 'all';
let editingCart = null;
let editingNewCart = false;

//get the element(whole) by its id and store it in a variable grid
const grid = document.getElementById('grid');
const summary = document.getElementById('summary');
const filters = document.getElementById('filters');
const editor = document.getElementById('editor');
const addButton = document.getElementById('addBtn');
const metadataRef = () => cloudDb.collection("_metadata").doc("cartTracker");
addButton.disabled = true;


//loops through the list and builds one HTML block per cart
function render(){
    renderLocations();
    grid.replaceChildren();
    summary.replaceChildren();
    filters.querySelectorAll("button[data-filter]").forEach(function(button){
        const isActive = button.dataset.filter === currentFilter;
        button.classList.toggle("active-filter", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });
    if(!cloudReady) return;

    const text = searchInput.value.toLowerCase().trim();

    const shown = carts.filter(function(cart){
        const matchesStatus = currentFilter === "all"|| cart.status === currentFilter;
        const matchesLocation = !currentLocation || cart.location === currentLocation;
        const matchesText = !text ||
        (cart.id + " " + cart.owner + " " + cart.location).toLowerCase().includes(text);
        return matchesStatus && matchesLocation && matchesText;
        // return currentFilter === 'all' || cart.status === currentFilter;
    });

    renderSummary();
    if(!shown.length){
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = t("noCarts");
        grid.append(empty);
        return;
    }

    shown.forEach(function(cart){
        const tile = document.createElement("div");
        tile.className = `tile ${cart.status}`;
        tile.dataset.id = cart.id;

        const title = document.createElement("div");
        title.className = "cart-number";
        const number = document.createElement("span");
        number.className = "cart-id";
        number.textContent = `${t("cartNumber")} ${cart.id}`;
        title.append(number);
        if(cart.owner){
            const owner = document.createElement("span");
            owner.className = "cart-owner";
            owner.textContent = cart.owner.toUpperCase();
            title.append(owner);
        }

        const status = document.createElement("p");
        status.className = `cart-status ${cart.status}`;
        const statusLabelElement = document.createElement("strong");
        statusLabelElement.textContent = statusLabel(cart.status);
        status.textContent = `${t("status")}: `;
        status.append(statusLabelElement);

        const floor = document.createElement("p");
        floor.className = "floor-text";
        const floorValue = document.createElement("strong");
        floorValue.textContent = cart.location;
        floor.textContent = `${t("floorNumber")} `;
        floor.append(floorValue);

        tile.append(title, status, floor);
        grid.append(tile);
    });
}

function renderSummary(){
    const counts = [
        {key: "totalCarts", className: "total", count: carts.length},
        {key: "totalInUse", className: "in-use", count: carts.filter(cart => cart.status === "in_use").length},
        {key: "totalIdle", className: "idle", count: carts.filter(cart => cart.status === "vacant").length},
        {key: "totalSpare", className: "spare", count: carts.filter(cart => cart.status === "spare").length}
    ];

    counts.forEach(function(item){
        const card = document.createElement("div");
        card.className = `stat ${item.className}`;

        const number = document.createElement("b");
        number.className = "summaryNum";
        number.textContent = item.count;

        const label = document.createElement("span");
        label.textContent = t(item.key);

        card.append(number, label);
        summary.append(card);
    });
}

function openEditor(cart, isNew = false){
    editingCart = cart;
    editingNewCart = isNew;
    document.getElementById('editorTitle').textContent = isNew
        ? t("addCart")
        : `${t("cartNumber")} ${cart.id}`;
    document.getElementById('cartNumberInput').value = isNew ? "auto" : cart.id;
    document.getElementById('statusInput').value = cart.status;
    document.getElementById('ownerInput').value = cart.owner;
    document.getElementById('locationInput').value = cart.location;
    document.getElementById('deleteBtn').hidden = isNew;
    editor.showModal();
}

filters.addEventListener("click", function (event){
    const button = event.target.closest('button');
    if(!button || !button.dataset.filter) return;
    currentFilter = button.dataset.filter;
    render();
});

grid.addEventListener('click', function (event){
    const tile = event.target.closest('.tile');
    if(!tile) return;
    const id = Number(tile.dataset.id);
    openEditor(carts.find(function (c) {return c.id === id;}));
});

document.getElementById('addBtn').addEventListener('click', function (){
    if(!cloudReady) return;
    currentFilter = "all";
    currentLocation = "";
    searchInput.value = "";
    render();
    openEditor({status: "spare", owner: "", location: ""}, true);
});

document.getElementById('saveBtn').addEventListener('click', async function (){
    if(!cloudReady || !editingCart) return;
    const rawCartId = document.getElementById('cartNumberInput').value.trim();
    const isAutomatic = rawCartId === "auto";
    const requestedId = isAutomatic && editingNewCart ? null : Number(rawCartId);
    if((!isAutomatic && rawCartId !== "" && !/^\d+$/.test(rawCartId)) || (requestedId !== null && (
        !Number.isSafeInteger(requestedId) ||
        requestedId < 1 ||
        requestedId > 50 ||
        requestedId >= Number.MAX_SAFE_INTEGER
    ))){
        setConnectionStatus("invalidCartNumber", true);
        return;
    }
    if(requestedId === null && !editingNewCart){
        setConnectionStatus("invalidCartNumber", true);
        return;
    }
    const cartFields = {
        status: document.getElementById('statusInput').value,
        owner: document.getElementById('ownerInput').value,
        location: document.getElementById('locationInput').value
    };
    try {
        const updatedCart = await saveCart(
            cartFields,
            requestedId,
            editingNewCart ? null : editingCart.id
        );
        editingCart = updatedCart;
        editingNewCart = false;
        editor.close();
        setConnectionStatus(localDataWarning ? "localDataWarning" : "connected", localDataWarning);
    } catch(error) {
        console.error("Could not save cart.", error);
        setConnectionStatus(
            error.code === "duplicate-cart-number"
                ? "duplicateCartNumber"
                : error.code === "cart-number-limit"
                    ? "cartNumberLimitReached"
                    : "saveError",
            true
        );
    }
});

document.getElementById('cancelBtn').addEventListener('click', function(){
    editor.close();
    editingCart = null;
    editingNewCart = false;
});

document.getElementById('deleteBtn').addEventListener('click', async function (){
    if(!carts.includes(editingCart)){
        editor.close();
        editingCart = null;
        editingNewCart = false;
        return;
    }
    if(confirm(`${t("deleteConfirm")} ${editingCart.id}?`)){
        try {
            await cloudDb.collection("carts").doc(String(editingCart.id)).delete();
            editor.close();
            setConnectionStatus(localDataWarning ? "localDataWarning" : "connected", localDataWarning);
        } catch(error) {
            console.error("Could not delete cart.", error);
            setConnectionStatus("deleteError", true);
        }
    }
})


function renderLocations(){
    const locations = [...new Set(carts.map(c => c.location).filter(Boolean))].sort();
    if(currentLocation && !locations.includes(currentLocation)){
        currentLocation = "";
    }

    locationSelect.replaceChildren();
    const allLocationsOption = document.createElement("option");
    allLocationsOption.value = "";
    allLocationsOption.textContent = t("allLocations");
    locationSelect.append(allLocationsOption);
    locations.forEach(function(location){
        const option = document.createElement("option");
        option.value = location;
        option.textContent = location;
        locationSelect.append(option);
    });
    locationSelect.value = currentLocation;
};

async function initializeCloudData(){
    const initialCarts = getInitialCarts();
    const initializationRef = metadataRef();
    await cloudDb.runTransaction(async function(transaction){
        const metadata = await transaction.get(initializationRef);
        if(metadata.exists) return;

        initialCarts.forEach(function(cart){
            transaction.set(cloudDb.collection("carts").doc(String(cart.id)), cart);
        });
        const nextCartId = initialCarts.reduce((highest, cart) => Math.max(highest, cart.id), 0) + 1;
        transaction.set(initializationRef, {
            nextCartId,
            initializedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    });
}

async function saveCart(cartFields, requestedId, previousId){
    const reference = metadataRef();
    return cloudDb.runTransaction(async function(transaction){
        const metadata = await transaction.get(reference);
        if(!metadata.exists) throw new Error("Cart tracker metadata has not been initialized.");
        let nextCartId = Number(metadata.data().nextCartId);
        if(!Number.isSafeInteger(nextCartId) || nextCartId < 1){
            throw new Error("The next cart ID in Firestore is invalid.");
        }

        let previousReference = null;
        if(previousId !== null){
            previousReference = cloudDb.collection("carts").doc(String(previousId));
            const previousCart = await transaction.get(previousReference);
            if(!previousCart.exists) throw new Error("The cart being edited no longer exists.");
        }

        let cartId = requestedId;
        if(cartId === null){
            while(true){
                if(nextCartId > 50){
                    const error = new Error("No cart numbers are available from 1 to 50.");
                    error.code = "cart-number-limit";
                    throw error;
                }
                const candidate = cloudDb.collection("carts").doc(String(nextCartId));
                const candidateSnapshot = await transaction.get(candidate);
                if(!candidateSnapshot.exists) {
                    cartId = nextCartId;
                    break;
                }
                nextCartId += 1;
            }
        }

        const cartReference = cloudDb.collection("carts").doc(String(cartId));
        if(cartId !== previousId){
            const existingCart = await transaction.get(cartReference);
            if(existingCart.exists){
                const error = new Error("The requested cart number is already in use.");
                error.code = "duplicate-cart-number";
                throw error;
            }
        }

        const cart = normalizeCart({...cartFields, id: cartId});
        transaction.set(cartReference, cart);
        if(previousId !== null && previousId !== cartId){
            transaction.delete(previousReference);
        }
        nextCartId = Math.max(nextCartId, cartId + 1);
        transaction.update(reference, {nextCartId});
        return cart;
    });
}

function startCloudSync(){
    const config = window.cartTrackerFirebaseConfig;
    const configValues = config && [
        config.apiKey,
        config.authDomain,
        config.projectId,
        config.appId
    ];
    if(!configValues || configValues.some(value => !value || value.startsWith("YOUR_"))){
        setConnectionStatus("setupRequired", true);
        return;
    }
    if(typeof firebase === "undefined"){
        setConnectionStatus("cloudError", true);
        return;
    }

    try {
        firebase.initializeApp(config);
        cloudDb = firebase.firestore();
    } catch(error) {
        console.error("Could not initialize Firebase.", error);
        setConnectionStatus("cloudError", true);
        return;
    }

    initializeCloudData().then(function(){
        cloudDb.collection("carts").onSnapshot(function(snapshot){
            carts = snapshot.docs
                .map(document => normalizeCart(document.data(), document.id))
                .sort((a, b) => a.id - b.id);
            cloudReady = true;
            addButton.disabled = false;
            setConnectionStatus(localDataWarning ? "localDataWarning" : "connected", localDataWarning);
            render();
        }, function(error){
            console.error("Could not listen for cart updates.", error);
            cloudReady = false;
            addButton.disabled = true;
            setConnectionStatus("cloudError", true);
        });
    }).catch(function(error){
        console.error("Could not initialize shared cart data.", error);
        setConnectionStatus("cloudError", true);
    });
}

searchInput.addEventListener('input', render);

locationSelect.addEventListener('change', function (){
    currentLocation = locationSelect.value;
    render();
});

document.getElementById('languageBtn').addEventListener('click', function (){
    currentLanguage = currentLanguage === "en" ? "ko" : "en";
    localStorage.setItem("language", currentLanguage);
    applyTranslations();
    render();
});

populateEditorOptions();
applyTranslations();
render();
startCloudSync();