# Architecture rules
- Keep manual and URL-code room entry in the shared roomEntry helper so both paths use the same passcode validation and session creation without changing backend permissions.
- Generate shareable room URLs using the published app origin so links copied from preview also open the public app.