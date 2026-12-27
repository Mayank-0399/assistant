# UI design and React Bits

Apply these rules to every design change in this repository.

- Check [React Bits](https://reactbits.dev/llms.txt) for a suitable component before building custom animations, backgrounds or interactive UI primitives.
- Install with `npx shadcn@latest add @react-bits/<ComponentName>-TS-TW`. Match the project stack. Use `-JS-TW` for JavaScript with Tailwind or `-JS-CSS` for this JavaScript and plain CSS project.
- Keep layouts compact, minimal and easy to scan. Use restrained motion, respect reduced motion and preserve usable controls if WebGL is unavailable.
- Never place heavy WebGL or shader backgrounds behind an active message feed or a text-heavy list. Unmount lobby effects before entering the conversation.

## Chat and room interfaces

- Prefer AnimatedList for sidebar room lists and message feeds.
- Prefer BubbleMenu for compact composer actions such as attachments, splitting a bill or credits.
- Use BorderGlow sparingly on active room cards or pinned or settled messages.
- Use ProfileCard for member hover popovers with subtle holographic effects and glare.
- Reserve Aurora and Grainient for empty states or lobby backgrounds at low opacity.
- Prefer micro loaders and toggles for typing and connection states.
- Choose effects that support the task. Keep conversation text, consent controls and manual stop easy to find and operate on desktop and mobile.
