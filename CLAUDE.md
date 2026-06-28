# CLAUDE.md — aio-usb-drive

Documentation and reference repository for a curated multiboot USB drive toolkit. No runnable code — the repo is a guide for building a "Swiss-army knife" USB using Ventoy.

## Repository layout

```
aio-usb-drive/
├── README.md     # Primary doc: program list, setup guide, usage, FAQ
├── image.png     # Screenshot referenced by README
└── LICENSE       # MIT
```

## What this repo is

This is a reference guide, not a software project. It documents:

- Which ISOs to download and copy onto a Ventoy USB drive
- How to set up Ventoy itself
- Usage instructions (boot order, BIOS steps)
- FAQ answers (Netboot.xyz requires ethernet, GParted is inside SystemRescue, etc.)
- A community picks section for tools added by contributors

## Ventoy model

ISOs are copied to the USB root. Ventoy presents them as a boot menu. No scripts run on the host. The repo holds no binaries or ISOs — only documentation and download links.

## Contributing conventions

- **Programs table columns:** Name, Description, Download (link badge). Keep the table alphabetical within each section (Open-source / Closed-source).
- **Community Pick:** same table format under `## Community Pick`. Add name + description + download link. No editorial opinion in the table; the README intro is the place for that.
- **Download links:** use direct download pages, not mirror-picker intermediaries. Prefer official project sites.
- **Issue templates** exist for bug reports and feature requests — use them when filing issues.
- **Branch convention for contributions:** fork → `feat/<topic>` → PR to `main`.
- **Commit style:** conventional commits (`feat:`, `fix:`, `docs:`).

## What to avoid

- Do not add scripts, binaries, or ISOs to the repo — this stays documentation-only.
- Do not link to unofficial or aggregator mirrors without noting the provenance.
- Do not add programs that require a paid license without clearly noting cost in the description.
- Do not restructure the README headings without a good reason — existing bookmarks and contributors rely on the current shape.
