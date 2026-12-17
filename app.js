const FAST_DELAY = 100;

const SLOW_DELAY = 1000;

const COMPARE_DELAY_A = 500;

const COMPARE_DELAY_B = 1000;

const delaySelect = document.getElementById("delay");

const failBox = document.getElementById("fail");

const statusBanner = document.getElementById("status");

const loadButton = document.getElementById("load");

const searchInput = document.getElementById("search");

const resultsList = document.getElementById("results");

const saveForm = document.getElementById("save-form");

const newItemInput = document.getElementById("new-item");

const saveButton = document.getElementById("save");

const compareButton = document.getElementById("compare");

const timingDisplay = document.getElementById("timing");

let latestRequestId = 0;

let isSaving = false;

function getDelay() {
if (delaySelect.value === "fast") {
  return FAST_DELAY;
}
if (delaySelect.value === "slow") {
  return SLOW_DELAY;
}
  return FAST_DELAY + Math.random() * (SLOW_DELAY - FAST_DELAY);
}

function shouldFail() {
  return failBox.checked;
}

function loadItems(query, delay, forceFail) {
  return new Promise(function (resolve, reject) {
    setTimeout(function () {
    if (forceFail) {
      reject(new Error("The load failed."));
      return;
    }
    const searchText = query.trim().toLowerCase();
    const matchingItems = itemList.filter(function (item) {
      return item.toLowerCase().includes(searchText);
    });
      resolve(matchingItems);
    }, delay);
});
}

function saveItem(name, delay, forceFail) {
  return new Promise(function (resolve, reject) {
    setTimeout(function () {
    if (forceFail) {
      reject(new Error("The save failed."));
      return;
    }
    itemList.push(name);
    resolve(name);
    }, delay);
  });
}

function setState(state, message) {
  statusBanner.dataset.state = state;
  statusBanner.textContent = message;
}

function renderList(matchedItems) {
  resultsList.replaceChildren();
  for (const item of matchedItems) {
    const listItem = document.createElement("li");
    listItem.textContent = item;
    resultsList.append(listItem);
  }
}

async function runList(query) {
  const requestId = ++latestRequestId;
  setState("loading", "Loading...");
  try {
    const matchedItems = await loadItems(query, getDelay(), shouldFail());
    if (requestId !== latestRequestId) {
      return;
    }
    renderList(matchedItems);
    if (matchedItems.length === 0) {
      setState("empty", "Empty: no items found.");
    } else {
    setState("success", "Success: " + matchedItems.length + " items.");
    }
  } catch (error) {
    if (requestId !== latestRequestId) {
      return;
    }
    setState("error", "Error: " + error.message);
  }
}

async function handleSave(event) {
  event.preventDefault();
  if (isSaving) {
    return;
  }
  isSaving = true;
  saveButton.disabled = true;
  setState("loading", "Saving...");
  try {
    const name = await saveItem(newItemInput.value.trim(), getDelay(), shouldFail());
    setState("success", "Success: saved " + name + ".");
    newItemInput.value = "";
  } catch (error) {
    setState("error", "Error: " + error.message);
  } finally {
    isSaving = false;
    saveButton.disabled = false;
  }
}

async function handleCompare() {
  compareButton.disabled = true;
  timingDisplay.textContent = "";
  setState("loading", "Comparing");
  try {
    let startTime = performance.now();
    await loadItems("", COMPARE_DELAY_A, shouldFail());
    await loadItems("", COMPARE_DELAY_B, shouldFail());
    const sequential = performance.now() - startTime;

    startTime = performance.now();
    await Promise.all([
      loadItems("", COMPARE_DELAY_A, shouldFail()),
      loadItems("", COMPARE_DELAY_B, shouldFail())
    ]);
    const concurrent = performance.now() - startTime;

    timingDisplay.textContent = "Sequential: " + Math.round(sequential) + " ms. Concurrent: " + Math.round(concurrent) + " ms.";
    setState("success", "Success");
  } catch (error) {
    setState("error", "Error: " + error.message);
  } finally {
    compareButton.disabled = false;
  }
}

loadButton.addEventListener("click", function () {
  runList("");
});
searchInput.addEventListener("input", function () {
  runList(searchInput.value);
});

saveForm.addEventListener("submit", handleSave);

compareButton.addEventListener("click", handleCompare);