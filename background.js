const extApi = typeof browser !== "undefined" ? browser : chrome;

function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function fromBase64Utf8(base64) {
    const clean = base64.replace(/\n/g, "");
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
}

function notify(title, message) {
    extApi.notifications.create({
        type: "basic",
        iconUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        title,
        message
    });
}

function storageGet(defaults) {
    return new Promise((resolve) => {
        extApi.storage.local.get(defaults, (items) => resolve(items));
    });
}

async function getExistingFile(owner, repo, branch, path, token) {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`;

    const res = await fetch(url, {
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28"
        }
    });

    if (res.status === 404) return null;
    if (!res.ok) {
        throw new Error(`GET failed (${res.status}): ${await res.text()}`);
    }
    return res.json();
}

async function putFile(owner, repo, branch, path, content, message, token, sha) {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodedPath}`;

    const payload = {
        message,
        content: toBase64Utf8(content),
        branch
    };
    if (sha) payload.sha = sha;

    const res = await fetch(url, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    if (!res.ok) {
        throw new Error(`PUT failed (${res.status}): ${await res.text()}`);
    }
    return res.json();
}

async function handleSubmission(submission) {
    console.log(
        "Pushing submission:",
        submission.slug,
        "chars:",
        submission.code.length,
        "lines:",
        submission.code.split("\n").length
    );
    const config = await storageGet({
        token: "",
        owner: "",
        repo: "",
        branch: "main"
    });

    if (!config.token || !config.owner || !config.repo) {
        notify("GitHub Auto-Push", "Set your GitHub token, owner, and repo in extension options.");
        return;
    }

    const filePath = `${submission.platform}/${submission.slug}/solution.${submission.ext}`;
    const commitMessage = `solve(${submission.platform}): ${submission.title} [${submission.language}, ${submission.runtime}]`;

    const existing = await getExistingFile(
        config.owner,
        config.repo,
        config.branch,
        filePath,
        config.token
    );

    if (existing && existing.content) {
        const currentRemoteCode = fromBase64Utf8(existing.content).trim();
        if (currentRemoteCode === submission.code.trim()) {
            return;
        }
    }

    await putFile(
        config.owner,
        config.repo,
        config.branch,
        filePath,
        submission.code,
        commitMessage,
        config.token,
        existing?.sha
    );

    notify("Pushed to GitHub", `${submission.title} -> ${filePath}`);
}

extApi.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.action === "PUSH_SUBMISSION") {
        handleSubmission(message.submission)
            .then(() => sendResponse({ ok: true }))
            .catch((err) => {
                console.error("GitHub push error:", err);
                notify("GitHub Push Failed", err.message);
                sendResponse({ ok: false, error: err.message });
            });
        return true;
    }
});
function buildCommitMessage(sub, isUpdate) {
    const verb = isUpdate ? "update" : "add";
    const label = sub.title || sub.slug;
    const lang = sub.language && sub.language !== "txt" ? sub.language : sub.ext;
    const runtimePart = sub.runtime && sub.runtime !== "N/A" ? `, ${sub.runtime}` : "";
    return `${verb} ${sub.platform} solution: ${label} (${lang}${runtimePart})`;
}