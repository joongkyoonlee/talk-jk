# Architecture rules
- Keep manual and URL-code room entry in the shared roomEntry helper so both paths use the same passcode validation and session creation without changing backend permissions.
- Generate shareable room URLs using the published app origin so links copied from preview also open the public app.- Build react-three-fiber scene nodes with createElement, not JSX, because the dev source tagger adds data-* props that crash three object props.
