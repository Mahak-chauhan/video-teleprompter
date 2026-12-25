// Runs inside index.html (see run_tests.py), with a fresh browser profile.
addEventListener("load", () => setTimeout(async () => {
    const ok = (name, value) => console.log((value ? "PASS " : "FAIL ") + name);
    const sleep = ms => new Promise(done => setTimeout(done, ms));
    const click = action => document.querySelector(`[data-action="${action}"]`).click();
    const key = (code, repeat) => document.body.dispatchEvent(new KeyboardEvent("keydown", { code, repeat, bubbles: true }));
    const long = Array(30).fill("A line of the speech that is long enough to wrap on screen.").join("\n\n");

    try {
        useText(long);
        ok("loads a script", ready && speech.textContent === long);
        const top = position;
        click("next"); ok("forward", position < top);
        click("back"); ok("back", position === top);
        click("faster"); ok("faster", speed.value === "25");
        click("bigger"); ok("bigger text", fontSize === 52 || fontSize === 34);

        playButton.click(); ok("countdown", $("countdown").textContent === "3");
        key("Space", true); ok("held Space is ignored", !!countTimer);
        await sleep(3500); ok("plays after countdown", playing);
        pause();

        moveBy(-1e7); restart(); ok("restart shows Play", playButton.textContent.includes("Play"));
        moveBy(-(startPos() - endPos()) / 2);
        speech.style.maxWidth = "400px"; dispatchEvent(new Event("resize"));
        ok("resize keeps place", Math.abs(done() - 0.5) < 0.01);

        useText("New words");
        $("undo-button").click(); ok("undo restores script", speech.textContent === long);
        ok("markdown cleaned", stripMarkdown("# Hi **there**") === "Hi there");

        const savedMirror = () => JSON.parse(localStorage.getItem("teleprompter-prefs") || "{}").mirror;
        key("KeyM");
        ok("mirror toggles on and saves", document.body.classList.contains("mirror") && savedMirror() === true);
        document.body.classList.remove("mirror");
        loadPrefs();
        ok("mirror restores on load", document.body.classList.contains("mirror"));
        key("KeyM");
        ok("mirror toggles off and saves", !document.body.classList.contains("mirror") && savedMirror() === false);

        HTMLAnchorElement.prototype.click = function () {}; // no real download in tests
        await cameraOn(); ok("camera starts", !!camera && !recordButton.hidden);
        restart(); record(); ok("record waits for countdown", waiting && !recorder);
        pause(); ok("countdown can be cancelled", !waiting && !recorder);
        record(); await sleep(4500); ok("records after countdown", recorder?.state === "recording");
        pause(); ok("pausing text keeps recording", recorder?.state === "recording");
        record(); await sleep(1500); ok("stop gives a video", !recorder && saveLink.href.startsWith("blob:") && /\.(mp4|webm)$/.test(saveLink.download));
        const unload = () => {
            const event = new Event("beforeunload", { cancelable: true });
            dispatchEvent(event);
            return event.defaultPrevented;
        };
        ok("warns before closing unsaved video", unload());
        const realConfirm = window.confirm;
        let asked = false;
        try {
            window.confirm = () => { asked = true; return false; };
            beginRecording();
            ok("warns before replacing unsaved video", asked && !recorder);
            saveLink.dispatchEvent(new Event("click"));
            ok("stops warning after pressing Save video", !unload());
            asked = false;
            beginRecording();
            ok("does not warn after pressing Save video", !asked && recorder?.state === "recording");
        } finally {
            window.confirm = realConfirm;
        }
        stopRecording(); await sleep(1500);
        saveLink.dispatchEvent(new Event("click"));
        cameraOff(); ok("camera stops", !camera && recordButton.hidden);

        await cameraOn(); saveLink.removeAttribute("href");
        restart(); record(); await sleep(4500);
        camera.getTracks()[0].dispatchEvent(new Event("ended")); await sleep(1500);
        ok("lost camera saves the video and switches off", !camera && !recorder && saveLink.href.startsWith("blob:"));

        let threw = false;
        try { applyConfig("{}"); } catch { threw = true; }
        ok("rejects a file without a script", threw);

        useText("a\r\n\r\n\r\nb");
        ok("cleans up line endings and blank lines", speech.textContent === "a\n\nb");
        await openFile(new File(["x"], "a.exe"));
        ok("rejects unsupported file types", !$("toast").hidden && $("toast-text").textContent.includes("use a .txt, .md or .json file"));
    } catch (error) {
        ok("no crash: " + error.message, false);
    }
    console.log("DONE");
}, 600));
