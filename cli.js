
(function () {
    "use strict";

    var HOST = "Keerthan";
    var PROMPT = HOST + ">";
    var SEEN_KEY = "kb_cli_booted";

 
    var overlay = document.createElement("div");
    overlay.id = "ciscoCli";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Cisco style terminal");
    overlay.innerHTML =
        '<div class="cli-bar">' +
        '<div class="cli-dots"><span></span><span></span><span></span></div>' +
        '<div>Console - ' + HOST + ' (115200 8N1)</div>' +
        '<div><button id="cliSkip" type="button">Skip boot</button> ' +
        '<button id="cliClose" type="button">Exit to website</button></div>' +
        '</div>' +
        '<div id="cliScreen"></div>';
    document.body.appendChild(overlay);

    var screen = document.getElementById("cliScreen");
    var skipBtn = document.getElementById("cliSkip");
    var closeBtn = document.getElementById("cliClose");

    var skipped = false;
    var booting = false;
    var ready = false;
    var input = null;
    var history = [];
    var histIdx = 0;

   
    function sleep(ms) {
        return new Promise(function (r) { setTimeout(r, skipped ? 0 : ms); });
    }
    function scrollDown() { screen.scrollTop = screen.scrollHeight; }
    function esc(s) {
        return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    function print(html, cls) {
        var d = document.createElement("div");
        d.className = "cli-line" + (cls ? " " + cls : "");
        d.innerHTML = html === "" ? "&nbsp;" : html;
        screen.appendChild(d);
        scrollDown();
        return d;
    }

    var bootLines = [
        ["System Bootstrap, Version 15.0(1r)M, RELEASE SOFTWARE (fc1)", 250],
        ["Copyright (c) 2026 by Keerthan Bayar.", 150],
        ["", 100],
        ["Portfolio-Router platform with 16384 Kbytes of main memory", 200],
        ["", 100],
        ["BAR:Initializing flash: ", 0],
        ["program load complete, entry point: 0x80008000, size: 0x1b340", 250],
        ["", 100],
        ["Self decompressing the image : BAR2", 0],
        ["OK:[OK]", 150],
        ["", 80],
        ["Cisco IOS Software, KEERTHAN-PORTFOLIO Software (K-ENTERPRISE-M), Version 1.0(2026)", 250],
        ["Technical Support: Enterprise Support Engineer, IT Infrastructure | Networking | Cloud | Web", 250],
        ["Compiled Fri 18-Dec-26 by keerthan", 200],
        ["", 100],
        ["Loading profile modules...", 250],
        ["  Servers & Hardware ........ OK:[OK]", 180],
        ["  Storage ................... OK:[OK]", 180],
        ["  Networking ................ OK:[OK]", 180],
        ["  Security .................. OK:[OK]", 180],
        ["  Cloud ..................... OK:[OK]", 180],
        ["  MERN Stack ................ OK:[OK]", 180],
        ["", 100],
        ["%LINK-3-UPDOWN: Interface GitHub, changed state to up", 220],
        ["%LINK-3-UPDOWN: Interface LinkedIn, changed state to up", 220],
        ["%LINK-3-UPDOWN: Interface WhatsApp, changed state to up", 220],
        ["%LINEPROTO-5-UPDOWN: Line protocol on Interface Portfolio, changed state to up", 300],
        ["", 150]
    ];

    function animateBar(label, len, speed) {
        var line = print(esc(label));
        return new Promise(function (resolve) {
            var n = 0;
            var t = setInterval(function () {
                if (skipped) n = len;
                n++;
                line.innerHTML = esc(label) + '<span class="cli-hl">' + "#".repeat(Math.min(n, len)) + "</span>";
                scrollDown();
                if (n >= len) { clearInterval(t); resolve(); }
            }, speed);
        });
    }

    async function runBoot() {
        booting = true;
        ready = false;
        skipped = false;
        screen.innerHTML = "";
        skipBtn.style.display = "";

        for (var i = 0; i < bootLines.length; i++) {
            if (skipped) break;
            var text = bootLines[i][0];
            var wait = bootLines[i][1];

            if (text.indexOf("BAR:") === 0) {
                await animateBar(text.slice(4), 32, 45);
            } else if (text.indexOf("BAR2") !== -1 && text.indexOf("Self") === 0) {
                await animateBar("Self decompressing the image : ", 40, 35);
            } else if (text.indexOf("OK:") === 0) {
                print('<span class="cli-ok">' + esc(text.slice(3)) + "</span>");
            } else if (text.indexOf("OK:") > 0) {
                var p = text.split("OK:");
                print(esc(p[0]) + '<span class="cli-ok">' + esc(p[1]) + "</span>");
            } else if (text.indexOf("%") === 0) {
                print(esc(text), "cli-warn");
            } else {
                print(esc(text));
            }
            await sleep(wait);
        }

        if (skipped) {
            screen.innerHTML = "";
            print("Boot sequence skipped.", "cli-dim");
            print("");
        }

        skipBtn.style.display = "none";
        booting = false;
        try { sessionStorage.setItem(SEEN_KEY, "1"); } catch (e) {}
        showBanner();
        waitForReturn();
    }

    function showBanner() {
        print('<span class="cli-hl">*****************************************************</span>');
        print('<span class="cli-hl">*  Welcome to Keerthan Bayar\'s interactive portfolio *</span>');
        print('<span class="cli-hl">*  Enterprise Support Engineer | Bengaluru, India    *</span>');
        print('<span class="cli-hl">*****************************************************</span>');
        print("");
        print("Press RETURN to get started!");
        print("");
    }

    function waitForReturn() {
        var done = false;
        function go() {
            if (done) return;
            done = true;
            document.removeEventListener("keydown", onKey);
            ready = true;
            print("");
            print("Type <span class=\"cli-hl\">?</span> or <span class=\"cli-hl\">help</span> to list commands. " +
                  "Press <span class=\"cli-hl\">TAB</span> to auto-complete, " +
                  "<span class=\"cli-hl\">UP/DOWN</span> for history.", "cli-dim");
            print("");
            newPrompt();
        }
        function onKey(e) {
            if (e.key === "Enter") { e.preventDefault(); go(); }
        }
        document.addEventListener("keydown", onKey);
        screen.addEventListener("click", function once() {
            screen.removeEventListener("click", once);
            go();
        });
        // Auto-continue so mobile users aren't stuck
        setTimeout(go, 2500);
    }

    /* ---------- prompt ---------- */
    function newPrompt() {
        if (input) input.disabled = true;
        var row = document.createElement("div");
        row.className = "cli-prompt-row";
        row.innerHTML = '<span class="cli-prompt">' + esc(PROMPT) + "</span>";
        // Typed text is shown as plain text; the real input is invisible
        var typed = document.createElement("span");
        typed.className = "cli-typed";
        var cursor = document.createElement("span");
        cursor.className = "cli-cursor";
        input = document.createElement("input");
        input.id = "cliInput";
        input.type = "text";
        input.autocomplete = "off";
        input.autocapitalize = "off";
        input.spellcheck = false;
        input.setAttribute("aria-label", "Command input");
        row.appendChild(typed);
        row.appendChild(cursor);
        row.appendChild(input);
        screen.appendChild(row);
        var inp = input;
        function sync() {
            typed.textContent = inp.value;
            if (inp.disabled) cursor.style.display = "none";
            scrollDown();
        }
        inp.addEventListener("input", sync);
        inp.addEventListener("keydown", onInputKey);
        inp.addEventListener("keydown", function () { setTimeout(sync, 0); });
        input.focus();
        scrollDown();
    }

    /* ---------- the 10 commands ---------- */
    var line = '<span class="cli-dim">------------------------------------------------------------</span>';

    var commands = [
        { words: ["help"], desc: "Show all available commands", run: cmdHelp },
        { words: ["show", "version"], desc: "Who am I - system version / summary", run: cmdVersion },
        { words: ["show", "profile"], desc: "About me (running-config style)", run: cmdProfile },
        { words: ["show", "education"], desc: "Academic background", run: cmdEducation },
        { words: ["show", "experience"], desc: "Professional experience", run: cmdExperience },
        { words: ["show", "skills"], desc: "Technical skills and brands", run: cmdSkills },
        { words: ["show", "projects"], desc: "MERN stack projects", run: cmdProjects },
        { words: ["show", "interfaces"], desc: "Contact & social links (ip interface brief)", run: cmdInterfaces },
        { words: ["clear"], desc: "Clear the terminal screen", run: cmdClear },
        { words: ["exit"], desc: "Leave the CLI and go to the website", run: cmdExit }
    ];

    function cmdHelp() {
        print("Exec commands:");
        commands.forEach(function (c) {
            var name = c.words.join(" ");
            var pad = Array(Math.max(1, 22 - name.length)).join(" ");
            print("  <span class=\"cli-hl\">" + esc(name) + "</span>" + pad + esc(c.desc));
        });
        print("");
        print("Tip: abbreviations work like real IOS, e.g. <span class=\"cli-hl\">sh ver</span>, <span class=\"cli-hl\">sh pro</span>, <span class=\"cli-hl\">sh int</span>.", "cli-dim");
    }

    function cmdVersion() {
        print("Cisco IOS Software, KEERTHAN-PORTFOLIO Software, Version 1.0(2026)");
        print(line);
        print("Hostname          : Keerthan-Bayar");
        print("Role              : Enterprise Support Engineer");
        print("Company           : Sureworks Infotech Pvt. Limited");
        print("Location          : Raghuvanahalli, Bangalore, India");
        print("Uptime            : since December 2025 (current role)");
        print("Focus areas       : IT Infrastructure | Networking | Cloud | Web Development");
        print("Education         : Master's Degree, St. Aloysius College (7.6 CGPA)");
        print("Configuration reg : 0x2102");
    }

    function cmdProfile() {
        print("Building configuration...");
        print("Current configuration : 1024 bytes");
        print("!");
        print("hostname Keerthan-Bayar");
        print("!");
        print("description IT professional with hands-on experience in enterprise");
        print("description infrastructure, server and storage systems, networking");
        print("description and hardware testing.");
        print("!");
        print("description Background in MERN stack web development and UI design.");
        print("description Enjoys learning new technologies and solving technical problems.");
        print("!");
        print("interest infrastructure");
        print("interest networking");
        print("interest cloud-technologies");
        print("interest software-development");
        print("!");
        print("end");
    }

    function cmdEducation() {
        print("Education database");
        print(line);
        print('<span class="cli-hl">[1] Master\'s Degree</span>');
        print("    College : St. Aloysius College");
        print("    Dept    : Institute of Management and Information Technology");
        print("    Years   : 2023 - 2025");
        print("    Score   : 7.6 CGPA");
        print("");
        print('<span class="cli-hl">[2] Bachelor\'s Degree</span>');
        print("    College : Swamy Vivekananda Degree College, Puttur");
        print("    Years   : 2020 - 2023");
        print("    Score   : 70%");
    }

    function cmdExperience() {
        print('<span class="cli-hl">Enterprise Support Engineer</span> @ Sureworks Infotech Pvt. Limited');
        print("Location : Raghuvanahalli, Bangalore");
        print("Duration : December 2025 - Present  <span class=\"cli-ok\">[Currently Working]</span>");
        print(line);
        print("Key responsibilities:");
        print("  * Hardware testing and validation of enterprise servers, storage");
        print("    systems and IT assets");
        print("  * Configure and test server and storage infrastructure");
        print("  * Work with active and passive networking infrastructure");
        print("  * Support network connectivity, security and infrastructure activities");
        print("  * IT asset verification and infrastructure testing");
        print("  * Cloud networking and data-related infrastructure activities");
        print("");
        print("Hardware & networking brands:");
        print("  Dell | HP / HPE | Lenovo | Cisco | NetApp | IBM | Fortinet | Aruba | Huawei");
    }

    function cmdSkills() {
        print("Skill table");
        print(line);
        print('<span class="cli-hl">Server & Hardware</span> : Server Configuration, Hardware Testing, IT Infrastructure, IT Assets');
        print('<span class="cli-hl">Storage</span>           : Storage Configuration, Storage Testing, Data Infrastructure');
        print('<span class="cli-hl">Networking</span>        : Active/Passive Networking, Network Configuration, Troubleshooting');
        print('<span class="cli-hl">Security</span>          : Network Security, Infrastructure Security');
        print('<span class="cli-hl">Cloud</span>             : Cloud Networking, AWS Fundamentals, Cloud Infrastructure Learning');
        print('<span class="cli-hl">Web Development</span>   : HTML, CSS, JavaScript, React.js, Node.js, MongoDB, Express.js');
    }

    function cmdProjects() {
        print("Project table");
        print(line);
        print('<span class="cli-hl">[1] Regal Roofing</span>');
        print("    A MERN stack roofing materials booking platform. Customers browse");
        print("    products and order online with secure payment integration.");
        print("    Tech : MongoDB, Express.js, React.js, Node.js");
        print('    Repo : <a href="https://github.com/keerthanbayar/RegalRoofing" target="_blank" rel="noopener noreferrer">github.com/keerthanbayar/RegalRoofing</a>');
        print("");
        print('<span class="cli-hl">[2] Eatopia</span>');
        print("    A college canteen food ordering app. Supports customer orders,");
        print("    dine-in, take-out and admin management.");
        print("    Tech : MongoDB, Express.js, React.js, Node.js");
        print('    Repo : <a href="https://github.com/keerthanbayar/Eatopia" target="_blank" rel="noopener noreferrer">github.com/keerthanbayar/Eatopia</a>');
    }

    function cmdInterfaces() {
        print("Interface     Link                                       Status   Protocol");
        print(line);
        print('GitHub        <a href="https://github.com/keerthanbayar" target="_blank" rel="noopener noreferrer">github.com/keerthanbayar</a>               <span class="cli-ok">up</span>       <span class="cli-ok">up</span>');
        print('LinkedIn      <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer">linkedin.com</a>                              <span class="cli-ok">up</span>       <span class="cli-ok">up</span>');
        print('WhatsApp      <a href="https://wa.me/919072927909" target="_blank" rel="noopener noreferrer">wa.me/919072927909</a>                        <span class="cli-ok">up</span>       <span class="cli-ok">up</span>');
        print('Instagram     <a href="https://www.instagram.com/keerthan_bayar" target="_blank" rel="noopener noreferrer">instagram.com/keerthan_bayar</a>              <span class="cli-ok">up</span>       <span class="cli-ok">up</span>');
        print('Portfolio     <a href="#contact" id="cliContactLink">Contact form (exit CLI)</a>                    <span class="cli-ok">up</span>       <span class="cli-ok">up</span>');
        var l = document.getElementById("cliContactLink");
        if (l) l.addEventListener("click", function () { closeCli(); });
    }

    function cmdClear() { screen.innerHTML = ""; }

    function cmdExit() {
        print("Connection closed. Welcome to the website!", "cli-ok");
        setTimeout(closeCli, 500);
    }

  
    function matches(tokens) {
        return commands.filter(function (c) {
            if (tokens.length > c.words.length) return false;
            for (var i = 0; i < tokens.length; i++) {
                if (c.words[i].indexOf(tokens[i]) !== 0) return false;
            }
            return true;
        });
    }

    function execute(raw) {
        var cmd = raw.trim().toLowerCase();
        if (cmd === "") return;

        if (cmd === "?") { cmdHelp(); return; }

        if (cmd === "show ?" || cmd === "sh ?") {
            commands.filter(function (c) { return c.words[0] === "show"; })
                .forEach(function (c) {
                    print("  <span class=\"cli-hl\">" + esc(c.words[1]) + "</span>    " + esc(c.desc));
                });
            return;
        }

        var tokens = cmd.split(/\s+/);
        var exact = commands.filter(function (c) {
            return c.words.length === tokens.length && c.words.every(function (w, i) { return w.indexOf(tokens[i]) === 0; });
        });

        if (exact.length === 1) { exact[0].run(); return; }
        if (exact.length > 1) {
            print("% Ambiguous command: \"" + esc(raw.trim()) + "\"", "cli-err");
            return;
        }
        if (matches(tokens).length > 0) {
            print("% Incomplete command. Type <span class=\"cli-hl\">" + esc(tokens[0]) + " ?</span> for options.", "cli-err");
            return;
        }
        var pos = raw.length;
        print("% Invalid input detected at '^' marker.", "cli-err");
        print(esc(PROMPT + raw.trim()), "cli-dim");
        print(Array(PROMPT.length + 1).join(" ") + "^", "cli-err");
        print("Type <span class=\"cli-hl\">help</span> to see valid commands.", "cli-dim");
    }

    function onInputKey(e) {
        if (e.key === "Enter") {
            e.preventDefault();
            var val = input.value;
            input.disabled = true;
            if (val.trim()) { history.push(val); }
            histIdx = history.length;
            execute(val);
            if (overlay.classList.contains("open") && val.trim().toLowerCase().indexOf("ex") !== 0) {
                newPrompt();
            } else if (overlay.classList.contains("open")) {
                setTimeout(function () { if (overlay.classList.contains("open")) newPrompt(); }, 600);
            }
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (histIdx > 0) { histIdx--; input.value = history[histIdx]; }
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            if (histIdx < history.length - 1) { histIdx++; input.value = history[histIdx]; }
            else { histIdx = history.length; input.value = ""; }
        } else if (e.key === "Tab") {
            e.preventDefault();
            var tokens = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
            if (!tokens.length) return;
            var m = matches(tokens);
            if (m.length === 1) {
                input.value = m[0].words.join(" ");
            } else if (m.length > 1) {
                print(esc(PROMPT + input.value), "cli-dim");
                print(m.map(function (c) { return c.words.join(" "); }).join("    "));
            }
        } else if (e.key === "l" && e.ctrlKey) {
            e.preventDefault();
            cmdClear();
            newPrompt();
        }
    }

    function openCli(withBoot) {
        overlay.classList.add("open");
        document.body.style.overflow = "hidden";
        if (withBoot) {
            runBoot();
        } else if (!booting) {
            if (!ready) {
                screen.innerHTML = "";
                ready = true;
                print("Type <span class=\"cli-hl\">?</span> or <span class=\"cli-hl\">help</span> to list commands.", "cli-dim");
                print("");
                newPrompt();
            } else if (input) {
                input.disabled = false;
                input.focus();
            }
        }
    }

    function closeCli() {
        overlay.classList.remove("open");
        document.body.style.overflow = "";
    }

    skipBtn.addEventListener("click", function () { skipped = true; });
    closeBtn.addEventListener("click", closeCli);
    window.openKeerthanCli = function () { openCli(true); };

    document.addEventListener("click", function (e) {
        var t = e.target;
        var btn = t && t.closest ? t.closest("#cliOpenBtn") : null;
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        openCli(true); 
    }, true);
    screen.addEventListener("click", function () {
        if (input && !input.disabled && window.getSelection().toString() === "") input.focus();
    });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && overlay.classList.contains("open") && !booting) closeCli();
        if (e.ctrlKey && e.key === "`") {
            overlay.classList.contains("open") ? closeCli() : openCli(false);
        }
    });


})();
