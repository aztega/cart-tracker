//create carts as objects (one per cart) to store information about carts and their status (database)
const defaultCarts = [
  { id: 1,
    status: "In use",
    owner: "Kevlvine", 
    location: "Floor 9" },
  {
    id: 2,
    status: "spare",
    owner: "Joseph",
    location: "Floor 17",
  },
  { id: 3, 
    status: "vacant", 
    owner: "Junior", 
    location: "Floor 16" },

    { id: 4, 
    status: "vacant", 
    owner: "", 
    location: "Floor 16" },

     { id: 5,
       status: "In use",
    owner: "Ella", 
    location: "Floor 16" },

     { id: 6, 
    status: "vacant", 
    owner: "", 
    location: "Floor 16" },
];

function loadCarts(){
    const saved = localStorage.getItem('carts');
    if(saved){
        return JSON.parse(saved).map(function(cart){
            if(cart.status === "In use") cart.status = "In use";
            if(cart.status === "Spare") cart.status = "spare";
            return cart;
        });
    } return defaultCarts;
}

function saveCarts(){
    localStorage.setItem('carts', JSON.stringify(carts));
}
const carts = loadCarts();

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
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    cartNumber: "Cart #",
    floorNumber: "Floor #",
    noCarts: "No carts match.",
    deleteConfirm: "Delete cart #",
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
    save: "저장",
    cancel: "취소",
    delete: "삭제",
    cartNumber: "카트 번호:",
    floorNumber: "층:",
    noCarts: "일치하는 카트가 없습니다.",
    deleteConfirm: "카트 번호를 삭제하시겠습니까:",
    languageLabel: "English",
    languageName: "영어로 전환"
  }
};

function t(key){
    return translations[currentLanguage][key];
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
    const languageBtn = document.getElementById("languageBtn");
    languageBtn.textContent = t("languageLabel");
    languageBtn.setAttribute("aria-label", t("languageName"));
}

function statusLabel(status){
    if(status === "In use") return t("inUse");
    if(status === "vacant") return t("vacant");
    if(status === "spare" || status === "Spare") return t("spare");
    return status;
}

const searchInput = document.getElementById('searchInput');
const locationSelect = document.getElementById('locationSelect');

let currentFilter = 'all';
let editingCart = null;

//get the element(whole) by its id and store it in a variable grid
const grid = document.getElementById('grid');
const filters = document.getElementById('filters');
const editor = document.getElementById('editor');


//loops through the list and builds one HTML block per cart
function render(){
    renderLocations();

    const text = searchInput.value.toLowerCase().trim();

    const shown = carts.filter(function(cart){
        const matchesStatus = currentFilter === "all"|| cart.status === currentFilter;
        const matchesLocation = !currentLocation || cart.location === currentLocation;
        const matchesText = !text ||
        (cart.id + " " + cart.owner + " " + cart.location).toLowerCase().includes(text);
        return matchesStatus && matchesLocation && matchesText;
        // return currentFilter === 'all' || cart.status === currentFilter;
    });

    grid.innerHTML = shown.length ? "" : `<p class="empty">${t("noCarts")}</p>`;
    for (const cart of shown){
        grid.innerHTML += `
        <div class="tile ${cart.status}" data-id="${cart.id}">
        <b class="cart-number">${t("cartNumber")} ${cart.id} ${cart.owner.toUpperCase()}</b>
        <p class="cart-status ${cart.status}"><span>${t("status")}:</span> <strong>${statusLabel(cart.status)}</strong></p>
        <p class="floor-text">${t("floorNumber")} <strong>${cart.location}</strong></p>
        </div>`;
    }
}

function openEditor(cart){
    editingCart = cart;
    document.getElementById('editorTitle').textContent = `${t("cartNumber")} ${cart.id}`;
    document.getElementById('statusInput').value = cart.status === "In use" ? "In use" : cart.status.toLowerCase();
    document.getElementById('ownerInput').value = cart.owner;
    document.getElementById('locationInput').value = cart.location;
    editor.showModal();
}

filters.addEventListener("click", function (event){
    const button = event.target.closest('button');
    if(!button) return;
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
    const nextId = carts.length ? Math.max(...carts.map(c => c.id)) + 1 : 1;
    openEditor({id: nextId, status: "spare", owner: '', location: ''});
    
});

document.getElementById('saveBtn').addEventListener('click', function (){
    editingCart.status = document.getElementById('statusInput').value;
    editingCart.owner = document.getElementById('ownerInput').value;
    editingCart.location = document.getElementById('locationInput').value;
    if(!carts.includes(editingCart)) carts.push(editingCart);
    saveCarts();
    editor.close();
    render();
});

document.getElementById('cancelBtn').addEventListener('click', function(){
    editor.close();
});

document.getElementById('deleteBtn').addEventListener('click', function (){
    if(!carts.includes(editingCart)){
        editor.close();
        return;
    }
if(confirm(`${t("deleteConfirm")} ${editingCart.id}?`)){
    carts.splice(carts.indexOf(editingCart), 1);
    saveCarts();
    editor.close();
    render();
};
})


function renderLocations(){
    const locations = [...new Set(carts.map(c => c.location).filter(Boolean))].sort();
    if(currentLocation && !locations.includes(currentLocation)){
        currentLocation = "";
    }

    locationSelect.innerHTML = `<option value="">${t("allLocations")}</option>` +
    locations.map(l => `<option value="${l}">${l}</option>`).join("");
    locationSelect.value = currentLocation;
};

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

//when the data changes call render again
applyTranslations();
render();