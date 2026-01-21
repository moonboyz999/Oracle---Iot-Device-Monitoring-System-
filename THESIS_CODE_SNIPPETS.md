**Functional Code**
- **Blocks CRUD:** Core Firestore block management
  - [src/lib/firebase.ts#L149-L176](src/lib/firebase.ts#L149-L176) — `createBlock()` creates a block document
  - [src/lib/firebase.ts#L184-L206](src/lib/firebase.ts#L184-L206) — `getAllBlocks()` lists all blocks
  - [src/lib/firebase.ts#L211-L221](src/lib/firebase.ts#L211-L221) — `updateBlock()` updates block fields
  - [src/lib/firebase.ts#L227-L235](src/lib/firebase.ts#L227-L235) — `deleteBlock()` removes a block
- **Admin Add Block:** UI action to add and persist a block
  - [src/components/AdminDashboard.tsx#L563-L610](src/components/AdminDashboard.tsx#L563-L610) — `handleSaveNewBlock()` validates and saves
- **Room Creation & Device Linking:** End-to-end room + device association
  - [src/components/DashboardScreen.tsx#L208-L360](src/components/DashboardScreen.tsx#L208-L360) — `handleSaveRoom()` full flow
  - [src/components/DashboardScreen.tsx#L273-L281](src/components/DashboardScreen.tsx#L273-L281) — `firebaseDeviceAPI.linkDeviceToRoom()` call
  - [src/components/DashboardScreen.tsx#L302-L309](src/components/DashboardScreen.tsx#L302-L309) — `firebaseDeviceAPI.saveRoomMapping()` call
  - [src/lib/firebaseDeviceAPI.ts#L163-L220](src/lib/firebaseDeviceAPI.ts#L163-L220) — `linkDeviceToRoom()` implementation
  - [src/lib/firebaseDeviceAPI.ts#L463-L502](src/lib/firebaseDeviceAPI.ts#L463-L502) — `saveRoomMapping()` implementation

**Backend / Core Logic (screenshots)**
- Firebase login + role check: [src/components/LoginScreen.tsx#L19-L118](src/components/LoginScreen.tsx#L19-L118) — email/password sign-in, email verification gate, role derivation and profile write
- Role-based access load: [src/lib/AppContext.tsx#L26-L120](src/lib/AppContext.tsx#L26-L120) — listens to auth state, pulls `users/{uid}` role, email fallback, clears on logout
- Role-aware routing entry: [src/App.tsx#L120-L214](src/App.tsx#L120-L214) — redirects per role and handles logout splash

**IoT / Integration Logic (screenshots)**
- Firebase Functions device control wrapper: [src/lib/firebase-tuya-service.ts#L90-L143](src/lib/firebase-tuya-service.ts#L90-L143) — power ON/OFF via callable function with mock fallback and local state update
- Tuya command signing (client lib): [src/lib/tuya/tuya-device.ts#L158-L214](src/lib/tuya/tuya-device.ts#L158-L214) — POST `/devices/{id}/commands` with HMAC signature and switch_1 payload
- Node.js Tuya proxy (server-side): [proxy-server/server.js#L1-L138](proxy-server/server.js#L1-L138) — Express proxy, token caching, Tuya signature generation
- Device status fetch via proxy: [proxy-server/server.js#L140-L240](proxy-server/server.js#L140-L240) — GET `/api/device/status/:deviceId` signed request to Tuya OpenAPI

**Non-Functional Code**
- **Validation & UX Safeguards:** Prevent bad input and guide users
  - [src/components/AdminDashboard.tsx#L500-L540](src/components/AdminDashboard.tsx#L500-L540) — Block form validation in `handleEditBlock()`
  - [src/components/DashboardScreen.tsx#L232-L252](src/components/DashboardScreen.tsx#L232-L252) — Block capacity check
  - [src/components/DashboardScreen.tsx#L254-L266](src/components/DashboardScreen.tsx#L254-L266) — Duplicate room guard
- **Defaults & Resilience:** Auto-setup sane initial state
  - [src/lib/firebase.ts#L238-L261](src/lib/firebase.ts#L238-L261) — `initializeDefaultBlocks()` bootstrap
- **Security & Session Integrity:** Admin creates users without losing session
  - [src/lib/firebase.ts#L264-L340](src/lib/firebase.ts#L264-L340) — `createUserAccount()` via secondary auth, cleanup
- **Error Handling & Logging:** Try/catch with clear console diagnostics
  - [src/components/AdminDashboard.tsx#L606-L617](src/components/AdminDashboard.tsx#L606-L617) — Assignment save flow feedback
  - [src/lib/firebase.ts#L198-L206](src/lib/firebase.ts#L198-L206) — Block fetch logging

Tips for screenshots:
- Capture the function headers and immediate body for clarity.
- Prefer side-by-side shots: admin action (UI handler) + service/Firestore function.
- Include console logs in the frame where helpful to show behavior.