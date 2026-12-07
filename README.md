# GitHub Submission Auto-Push (`git-submit-sync`)

A lightweight, Manifest V3 browser extension that automatically detects accepted coding submissions across competitive programming and interview prep platforms and commits your full solution directly to a GitHub repository.

---

## Supported Platforms

* **LeetCode** (`leetcode.com`)
* **Codeforces** (`codeforces.com`)
* **GeeksforGeeks** (`geeksforgeeks.org`)
* **CodeChef** (`codechef.com`)
* **HackerRank** (`hackerrank.com`)

---

## Key Features

* **Submit-Gated Detection:** Only activates when you explicitly click a **Submit** button—browsing problems, typing code, or clicking **Run** will never trigger premature commits.
* **Full Test-Case Verification:** Waits for the final judging verdict and verifies that all test cases passed (rejecting partial passes, `Wrong Answer`, `Time Limit Exceeded`, `Runtime Error`, or `Compile Error`).
* **Multi-Line & Indentation Preservation:** Extracts source code with original newlines and indentation intact across Monaco, CodeMirror, Ace, and standard `<textarea>` editors.
* **Smart Updates:** Creates `<platform>/<problem-slug>/solution.<ext>` on your first solve and cleanly updates the existing file (preserving full Git commit history) if you submit an improved solution later.
* **Cross-Browser Compatibility:** Built on Manifest V3 for **Google Chrome**, **Brave**, **Microsoft Edge**, and **Mozilla Firefox**.

---

## Project Structure

```text
git-submit-sync/
├── manifest.json     # Extension permissions, host rules, and script registration
├── content.js        # Page observer, submit-click listener, verdict checker, and code extractor
├── background.js     # Service worker that formats commits and pushes files via the GitHub REST API
├── options.html      # Settings page UI for GitHub credentials and target repository
├── options.js        # Settings storage logic (CSP-compliant external script)
└── README.md         # Project documentation and user manual
```

---

## Step 1: Create a GitHub Fine-Grained Personal Access Token (PAT)

1. Log in to **GitHub** and go to **Settings** $\rightarrow$ **Developer settings** $\rightarrow$ **Personal access tokens** $\rightarrow$ **Fine-grained tokens**.
2. Click **Generate new token**.
3. Give the token a descriptive name (e.g., `git-submit-sync`) and set an expiration date.
4. Under **Repository access**, select **Only select repositories** and choose your target coding repository (e.g., `coding-practice`).
5. Under **Permissions** $\rightarrow$ **Repository permissions**, set **Contents** to **Read and write**.
6. Click **Generate token** and copy the token (`github_pat_...`).

---

## Step 2: Install the Extension

### Chrome, Brave, or Edge
1. Open your browser's extension management page:
   * Chrome: `chrome://extensions`
   * Brave: `brave://extensions`
   * Edge: `edge://extensions`
2. Enable **Developer mode** using the toggle in the top-right corner.
3. Click **Load unpacked** and select the `git-submit-sync` folder.

### Firefox
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...** and select `git-submit-sync/manifest.json`.

---

## Step 3: Configure Extension Settings

1. Open the extension's **Options** page (click **Details** $\rightarrow$ **Extension options** on Chrome/Brave/Edge, or **Preferences** in Firefox).
2. Fill in your GitHub details:
   * **Fine-Grained Personal Access Token:** Paste your `github_pat_...` token.
   * **GitHub Username / Org:** Your GitHub handle or organization name.
   * **Repository Name:** The exact name of your target repository (e.g., `coding-practice`).
   * **Branch:** The branch to push commits to (defaults to `main`).
3. Click **Save Settings**. You should see a green **Saved.** confirmation message.

---

## How to Use

1. Open any supported problem on LeetCode, Codeforces, GeeksforGeeks, CodeChef, or HackerRank.
2. Write and test your solution using **Run** as usual.
3. Click **Submit** when you are ready to submit your code.
4. Once the platform confirms **Accepted** (all test cases passed), the extension automatically commits your code to:
   ```text
   <platform>/<problem-slug>/solution.<ext>
   ```
   *(Example: `leetcode/two-sum/solution.py`)*
5. A browser notification confirms when the push succeeds.

---

## Re-Submitting an Improved Solution

* If you revisit a problem later and submit an optimized or refactored solution, the extension updates the existing `solution.<ext>` file in your repository and creates a new commit.
* Previous versions remain accessible anytime under the file's **History** view on GitHub.

---

## Troubleshooting

| Issue | Cause & Fix |
| :--- | :--- |
| **Nothing happens after an Accepted submission** | Verify your token, username, repository name, and branch on the Options page. Ensure your PAT has **Contents: Read and write** permission for that exact repository and has not expired. |
| **How to inspect logs** | Open `chrome://extensions`, click **Details** on the extension, and click **service worker** under **Inspect views** to view console logs and API responses. |
| **Changes to extension files don't take effect** | Click the **Reload** icon on the extension card in your browser's extension manager, then refresh any open coding problem tabs. |
| **Page feels sluggish after updating files** | Make sure you are running the latest `content.js` without `document.body.innerText` polling, and reload the problem tab. |