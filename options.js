const extApi = typeof browser !== "undefined" ? browser : chrome;

const tokenEl = document.getElementById("token");
const ownerEl = document.getElementById("owner");
const repoEl = document.getElementById("repo");
const branchEl = document.getElementById("branch");
const statusEl = document.getElementById("status");

extApi.storage.local.get(
    { token: "", owner: "", repo: "", branch: "main" },
    (items) => {
        tokenEl.value = items.token;
        ownerEl.value = items.owner;
        repoEl.value = items.repo;
        branchEl.value = items.branch;
    }
);

document.getElementById("save").addEventListener("click", () => {
    extApi.storage.local.set(
        {
            token: tokenEl.value.trim(),
            owner: ownerEl.value.trim(),
            repo: repoEl.value.trim(),
            branch: branchEl.value.trim() || "main"
        },
        () => {
            statusEl.textContent = "Saved.";
            setTimeout(() => {
                statusEl.textContent = "";
            }, 2000);
        }
    );
});