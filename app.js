// ==========================================
// 1. הגדרת עולם התלת-ממד והמצלמה
// ==========================================
const scene = new THREE.Scene();
const originalBgColor = 0x9ec9d2;
scene.background = new THREE.Color(originalBgColor); 
scene.fog = new THREE.Fog(originalBgColor, 120, 310);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// תאורה
const light = new THREE.DirectionalLight(0xffffff, 1.2);
light.position.set(20, 30, 20);
scene.add(light);
const ambientLight = new THREE.AmbientLight(0x999999); 
scene.add(ambientLight);

// פלטפורמות 
const worldSize = 400;
const worldEdge = worldSize / 2 - 1;
const floorGeometry = new THREE.BoxGeometry(worldSize, 0.5, worldSize); 
const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x54783b, roughness: 1 }); 
const mainFloor = new THREE.Mesh(floorGeometry, floorMaterial);
mainFloor.position.set(0, 0, 0);
scene.add(mainFloor);

const platformGeometry = new THREE.BoxGeometry(16, 0.5, 16);
const platformMaterial = new THREE.MeshStandardMaterial({ color: 0x777d70, roughness: 1 });
const highPlatform = new THREE.Mesh(platformGeometry, platformMaterial);
highPlatform.position.set(-15, 3, -15); 
scene.add(highPlatform);

const worldColliders = [];

function addWorldBlock(x, y, z, width, height, depth, material, solid = true) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    block.position.set(x, y, z);
    scene.add(block);
    if (solid) {
        worldColliders.push(new THREE.Box3().setFromCenterAndSize(
            block.position, new THREE.Vector3(width, height, depth)
        ));
    }
    return block;
}

function collidesWithWorld(position, radius = 0.45) {
    const bottom = position.y - 0.8;
    const top = bottom + 2.8;
    return worldColliders.some(box =>
        position.x + radius > box.min.x && position.x - radius < box.max.x &&
        position.z + radius > box.min.z && position.z - radius < box.max.z &&
        top > box.min.y && bottom < box.max.y
    );
}

function firstProjectileHit(start, end, targets, radius, canHit) {
    const direction = new THREE.Vector3().subVectors(end, start);
    const length = direction.length();
    if (length === 0) return null;
    const ray = new THREE.Ray(start, direction.normalize());
    let nearest = null;
    const checkBox = (box, npc) => {
        const hit = box.containsPoint(start) ? start.clone() : ray.intersectBox(box, new THREE.Vector3());
        if (!hit) return;
        const distance = hit.distanceTo(start);
        if (distance <= length && (!nearest || distance < nearest.distance)) {
            nearest = { npc, distance, point: hit };
        }
    };
    for (const box of worldColliders) checkBox(box, null);
    for (const npc of targets) {
        if (!npc.isAlive || (canHit && !canHit(npc))) continue;
        const position = npc.mesh.position;
        const box = new THREE.Box3(
            new THREE.Vector3(position.x - 0.7, position.y - 0.8, position.z - 0.7),
            new THREE.Vector3(position.x + 0.7, position.y + 1.8, position.z + 0.7)
        ).expandByScalar(radius);
        checkBox(box, npc);
    }
    return nearest;
}

function isMeleeHit(attacker, target, range) {
    const dx = target.position.x - attacker.position.x;
    const dz = target.position.z - attacker.position.z;
    const horizontalDistance = Math.hypot(dx, dz);
    if (horizontalDistance >= range || Math.abs(target.position.y - attacker.position.y) > 2.0) return false;
    if (horizontalDistance < 0.001) return true;
    const forward = dx * Math.sin(attacker.rotation.y) + dz * Math.cos(attacker.rotation.y);
    return forward / horizontalDistance >= -0.15;
}

function createMedievalLandscape() {
    const stone = new THREE.MeshStandardMaterial({ color: 0x939789, roughness: 1 });
    const darkStone = new THREE.MeshStandardMaterial({ color: 0x686f63, roughness: 1 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x624936, roughness: 1 });
    const roof = new THREE.MeshStandardMaterial({ color: 0x613d34, roughness: 1 });
    const road = new THREE.MeshStandardMaterial({ color: 0xb39c71, roughness: 1 });
    addWorldBlock(0, 0.255, 35, 9, 0.02, 110, road, false);
    addWorldBlock(-10, 0.26, 50, 20, 0.025, 5, road, false);
    addWorldBlock(-48, 0.255, 40, 96, 0.02, 7, road, false);

    // The gate is deliberately open; the visible walls and towers are solid.
    addWorldBlock(-13, 5.25, 82, 16, 10, 2, stone);
    addWorldBlock(13, 5.25, 82, 16, 10, 2, stone);
    addWorldBlock(0, 9.25, 82, 10, 2, 2, darkStone);
    addWorldBlock(-21, 5.25, 102, 2, 10, 40, stone);
    addWorldBlock(21, 5.25, 102, 2, 10, 40, stone);
    addWorldBlock(0, 5.25, 122, 44, 10, 2, stone);
    for (const x of [-21, 21]) {
        for (const z of [82, 122]) {
            addWorldBlock(x, 8.25, z, 7, 16, 7, darkStone);
            const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(5.5, 5, 4), roof);
            towerRoof.rotation.y = Math.PI / 4;
            towerRoof.position.set(x, 18.5, z);
            scene.add(towerRoof);
            for (const dx of [-2.4, 0, 2.4]) {
                addWorldBlock(x + dx, 17.25, z - 3.2, 1.2, 2, 1, stone, false);
            }
        }
    }
    addWorldBlock(0, 7.25, 110, 17, 14, 14, stone);
    addWorldBlock(0, 15, 110, 19, 1.5, 16, darkStone, false);
    addWorldBlock(0, 3.25, 102.9, 4, 6, 0.2, wood, false);
    for (let x = -18; x <= 18; x += 3) {
        if (Math.abs(x) < 6) continue;
        addWorldBlock(x, 11.25, 82, 1.5, 2, 2.2, stone, false);
    }
    addWorldBlock(-90, 4.25, 31, 2, 8, 14, stone);
    addWorldBlock(-90, 4.25, 49, 2, 8, 14, stone);
    addWorldBlock(-110, 4.25, 23, 40, 8, 2, stone);
    addWorldBlock(-110, 4.25, 57, 40, 8, 2, stone);
    addWorldBlock(-130, 4.25, 40, 2, 8, 36, stone);
    addWorldBlock(-115, 6.25, 40, 16, 12, 14, darkStone);
    for (const z of [23, 57]) {
        addWorldBlock(-90, 6.25, z, 6, 12, 6, darkStone);
        const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(4.5, 4, 4), roof);
        towerRoof.position.set(-90, 14.25, z);
        towerRoof.rotation.y = Math.PI / 4;
        scene.add(towerRoof);
    }
    const banner = new THREE.MeshStandardMaterial({ color: 0x9a4935, roughness: 1, side: THREE.DoubleSide });
    for (const x of [-21, 21]) {
        addWorldBlock(x, 20.25, 82, 0.15, 5, 0.15, wood, false);
        addWorldBlock(x + 1, 21.3, 82, 2, 1.8, 0.12, banner, false);
    }

    const trunkGeometry = new THREE.CylinderGeometry(0.35, 0.55, 4, 6);
    const leavesGeometry = new THREE.ConeGeometry(2.4, 6, 7);
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x674a32, roughness: 1 });
    const leavesMaterial = new THREE.MeshStandardMaterial({ color: 0x365d32, roughness: 1 });
    const grassGeometry = new THREE.ConeGeometry(0.12, 0.55, 3);
    const grassMaterial = new THREE.MeshStandardMaterial({ color: 0x71914b, roughness: 1 });
    const grassCount = 3200;
    const grass = new THREE.InstancedMesh(grassGeometry, grassMaterial, grassCount);
    const dummy = new THREE.Object3D();
    let seed = 19371;
    const random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    for (let i = 0; i < grassCount; i++) {
        const area = i < 1600 ? 110 : 370;
        const x = (random() - 0.5) * area;
        const z = (random() - 0.5) * area;
        dummy.position.set(x, 0.5, z);
        dummy.rotation.set(0, random() * Math.PI, 0);
        const onRoad = (Math.abs(x) < 5 && z > -20 && z < 90) || (x > -96 && x < 0 && Math.abs(z - 40) < 4);
        const inCastle = (Math.abs(x) < 24 && z > 79 && z < 125) || (x > -133 && x < -87 && z > 20 && z < 60);
        const onPlatform = x > -23 && x < -7 && z > -23 && z < -7;
        dummy.scale.setScalar(onRoad || inCastle || onPlatform ? 0 : 0.6 + random() * 1.2);
        dummy.updateMatrix();
        grass.setMatrixAt(i, dummy.matrix);
    }
    grass.userData.domainVegetation = true;
    scene.add(grass);
    const flowers = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.13, 5, 4),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
        260
    );
    const flowerColors = [0xf8e8bc, 0xd7b66b, 0xc98d88];
    for (let i = 0; i < flowers.count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        dummy.position.set(side * (7 + random() * 38), 0.58, -18 + random() * 90);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.7 + random() * 0.6);
        dummy.updateMatrix();
        flowers.setMatrixAt(i, dummy.matrix);
        flowers.setColorAt(i, new THREE.Color(flowerColors[i % flowerColors.length]));
    }
    flowers.userData.domainVegetation = true;
    scene.add(flowers);
    for (let i = 0; i < 75; i++) {
        const x = (random() - 0.5) * 350;
        const z = (random() - 0.5) * 350;
        if ((Math.abs(x) < 12 && z > -25 && z < 130) ||
            (Math.abs(x) < 30 && z > 70 && z < 135) ||
            (x > -140 && x < -80 && z > 15 && z < 65) ||
            (x > -100 && x < 0 && Math.abs(z - 40) < 9) ||
            (x > -28 && x < 2 && z > -28 && z < 2) ||
            (Math.abs(x) < 35 && Math.abs(z) < 35)) continue;
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.set(x, 2.25, z);
        scene.add(trunk);
        const crown = new THREE.Mesh(leavesGeometry, leavesMaterial);
        crown.position.set(x, 6.25, z);
        scene.add(crown);
        worldColliders.push(new THREE.Box3(
            new THREE.Vector3(x - 0.55, 0.25, z - 0.55),
            new THREE.Vector3(x + 0.55, 4.25, z + 0.55)
        ));
    }
}
createMedievalLandscape();

let isFMenuOpen = false;
let activeStyle = "None"; 
let currentFloorHeight = 1.05; 

// משתנים למערכת הקרב והריפוי
let lastCombatTime = 0;       
let lastRegenTime = 0;        
let lastAttackedNPC = null; 

// משתני ריספון וחסינות
let isPlayerInvulnerable = false;
let invulnerabilityTimer = 0;

// מערכת קומבו
let consecutivePlayerHits = 0;
let playerComboTimer = 0;
let playerAttackType = 0; 

// 1. הזרקת עיצובים (CSS) 
const style = document.createElement('style');
style.innerHTML = `
.radial-ability-menu { display: none; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 350px; background: rgba(15, 15, 25, 0.95); border: 3px solid #00ffff; border-radius: 15px; padding: 20px; color: white; font-family: Arial, sans-serif; z-index: 9999; box-shadow: 0 0 25px rgba(0, 255, 255, 0.4); text-align: center; }
.ability-btn { width: 100%; background: rgba(255, 255, 255, 0.05); border: 1px solid #00ffff; color: white; padding: 12px; margin: 8px 0; font-size: 16px; font-weight: bold; border-radius: 8px; cursor: pointer; transition: background 0.2s; }
.ability-btn:hover { background: #00ffff; color: black; }
.style-hud { position: fixed; top: 20px; left: 20px; background: rgba(0, 0, 0, 0.7); border: 1px solid #00ffff; padding: 10px 15px; border-radius: 5px; color: white; font-family: Arial, sans-serif; font-size: 14px; font-weight: bold; z-index: 9998; }
.ammo-hud { display: none; position: fixed; top: 50%; right: 20px; transform: translateY(-50%); background: rgba(0, 0, 0, 0.7); border: 2px solid #ffcc00; padding: 15px; border-radius: 10px; color: #ffcc00; font-family: monospace; font-size: 24px; font-weight: bold; z-index: 9998; box-shadow: 0 0 15px rgba(255, 204, 0, 0.4); }
.sharingan-overlay { display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; box-shadow: inset 0 0 150px rgba(255, 0, 0, 0.5); pointer-events: none; z-index: 9990; }
.action-bar { position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); display: flex; gap: 12px; z-index: 9998; }
.action-slot { width: 75px; height: 75px; background: rgba(10, 10, 15, 0.85); border: 2px solid #00ffff; border-radius: 10px; display: flex; flex-direction: column; justify-content: space-between; align-items: center; padding: 6px; color: white; font-family: Arial, sans-serif; box-shadow: 0 0 15px rgba(0, 255, 255, 0.2); position: relative; overflow: hidden; transition: all 0.1s ease; }
.slot-key { font-size: 11px; color: #00ffff; align-self: flex-start; font-weight: bold; z-index: 2; }
.slot-name { font-size: 10px; text-align: center; word-break: break-word; font-weight: bold; color: #ccc; z-index: 2; }
.cooldown-overlay { position: absolute; bottom: 0; left: 0; width: 100%; height: 0%; background: rgba(0, 255, 255, 0.25); z-index: 1; transition: height 0.1s linear; }
.radial-ability-menu { width: min(390px, 85vw); max-height: 80vh; overflow-y: auto; background: linear-gradient(145deg, #29352a, #171d19); border: 1px solid #c7a86c; border-radius: 12px; box-shadow: 0 18px 55px #0009, inset 0 0 0 4px #ffffff08; font-family: Georgia, serif; }
.radial-ability-menu h2 { color: #f0dfb1; letter-spacing: 0.08em; }
.ability-btn { border: 1px solid #8e825a; border-radius: 6px; background: #e9d8a610; color: #efe8d4; font-family: Georgia, serif; }
.ability-btn:hover { background: #b39355; color: #171d19; }
.style-hud, .ammo-hud { background: linear-gradient(135deg, #26342deB, #161d1aeb); border: 1px solid #bba06a; border-radius: 8px; color: #eee1bf; font-family: Georgia, serif; box-shadow: 0 5px 16px #0006; }
.ammo-hud { right: 16px; padding: 9px 12px; font: 700 13px system-ui, sans-serif; letter-spacing: .03em; }
.action-bar { gap: 8px; }
.action-slot { background: linear-gradient(155deg, #354238f5, #171d19f5); border: 1px solid #baa16a; border-radius: 8px; box-shadow: 0 5px 16px #0008, inset 0 0 0 2px #ffffff0b; }
.slot-key { color: #dfc28a; font-family: Georgia, serif; font-size: 13px; }
.slot-name { color: #f4eddc; font-family: Georgia, serif; font-size: 11px; }
.cooldown-overlay { background: rgba(15, 20, 17, 0.72); }
.action-bar { --accent: #c9ab73; gap: 8px; }
.action-slot { width: 90px; height: 66px; padding: 8px; border-color: #ffffff24; background: linear-gradient(155deg, #25322df5, #101916f5); transition: border-color .2s, box-shadow .2s, transform .15s; }
.action-slot[data-active="true"] { border-color: var(--accent); box-shadow: 0 0 16px color-mix(in srgb, var(--accent) 45%, transparent), inset 0 0 12px #ffffff12; }
.action-slot.pressed { animation: slot-press .22s ease-out; }
.slot-key { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 6px; background: #ffffff14; color: var(--accent); font: 700 12px system-ui, sans-serif; }
.slot-name { font: 600 11px system-ui, sans-serif; line-height: 1.15; }
.slot-timer { position: absolute; top: 9px; right: 8px; z-index: 2; color: var(--accent); font: 700 10px system-ui, sans-serif; }
.cooldown-overlay { background: #080e0dc4; transition: height .1s linear; }
.chrono-charge { display: none; position: fixed; left: 50%; bottom: 125px; transform: translateX(-50%); width: 190px; padding: 9px 12px; border: 1px solid #83e9ff88; border-radius: 9px; background: #101f28e8; color: #d7faff; font: 600 12px system-ui, sans-serif; text-align: center; z-index: 9998; pointer-events: none; }
.chrono-charge-track { height: 5px; margin-top: 6px; background: #ffffff22; border-radius: 3px; overflow: hidden; }
.chrono-charge-fill { height: 100%; width: 0%; background: #83e9ff; }
.chrono-overlay { display: none; position: fixed; inset: 0; pointer-events: none; z-index: 9989; box-shadow: inset 0 0 100px #42c8ee50; background: #52b7dc0d; }
.domain-hud { position: fixed; top: 76px; left: 20px; width: 190px; padding: 9px 11px; border: 1px solid #d5bd85aa; border-radius: 8px; background: #101916e8; color: #f4eddc; font: 600 11px system-ui, sans-serif; z-index: 9998; pointer-events: none; }
.domain-track { height: 6px; margin-top: 6px; border-radius: 4px; background: #ffffff20; overflow: hidden; }
.domain-fill { height: 100%; width: 0%; background: #d5bd85; transition: width .15s linear; }
.domain-hud[data-ready="true"] { border-color: #ffe3a2; box-shadow: 0 0 15px #e9c87966; }
.domain-overlay { display: none; position: fixed; inset: 0; pointer-events: none; z-index: 9988; }
@keyframes slot-press { 50% { transform: translateY(-4px) scale(1.05); border-color: var(--accent); } }
@media (max-width: 700px) { .action-bar { bottom: 12px; gap: 5px; } .action-slot { width: 55px; height: 57px; padding: 5px; } .slot-name { font-size: 9px; } .slot-timer { top: 6px; right: 5px; } }
`;
document.head.appendChild(style);

// 2. יצירת אלמנטים ל-HUD
const hudDiv = document.createElement('div');
hudDiv.id = 'styleHud';
hudDiv.className = 'style-hud';
hudDiv.innerHTML = "Active Style: None";
document.body.appendChild(hudDiv);

const ammoDiv = document.createElement('div');
ammoDiv.id = 'ammoHud';
ammoDiv.className = 'ammo-hud';
ammoDiv.innerHTML = "SWORDS: 30 / 30";
document.body.appendChild(ammoDiv);

const sharinganOverlay = document.createElement('div');
sharinganOverlay.id = 'sharinganOverlay';
sharinganOverlay.className = 'sharingan-overlay';
document.body.appendChild(sharinganOverlay);

// 3. יצירת סרגל הריבועים
const barDiv = document.createElement('div');
barDiv.className = 'action-bar';
barDiv.innerHTML = `
    <div class="action-slot" id="slot1"><div class="cooldown-overlay" id="slot1CD"></div><span class="slot-key">1</span><span class="slot-timer" id="slot1Timer"></span><span class="slot-name" id="slot1Name">Empty</span></div>
    <div class="action-slot" id="slot2"><div class="cooldown-overlay" id="slot2CD"></div><span class="slot-key">2</span><span class="slot-timer" id="slot2Timer"></span><span class="slot-name" id="slot2Name">Empty</span></div>
    <div class="action-slot" id="slot3"><div class="cooldown-overlay" id="slot3CD"></div><span class="slot-key">3</span><span class="slot-timer" id="slot3Timer"></span><span class="slot-name" id="slot3Name">Empty</span></div>
    <div class="action-slot" id="slot4"><div class="cooldown-overlay" id="slot4CD"></div><span class="slot-key">4</span><span class="slot-timer" id="slot4Timer"></span><span class="slot-name" id="slot4Name">Empty</span></div>
`;
document.body.appendChild(barDiv);
const abilitySlots = [1, 2, 3, 4].map(i => ({
    slot: document.getElementById(`slot${i}`),
    name: document.getElementById(`slot${i}Name`),
    timer: document.getElementById(`slot${i}Timer`),
    overlay: document.getElementById(`slot${i}CD`)
}));
const chronoChargeUI = document.createElement('div');
chronoChargeUI.className = 'chrono-charge';
chronoChargeUI.innerHTML = '<div class="chrono-charge-label">Hold left mouse to charge</div><div class="chrono-charge-track"><div class="chrono-charge-fill"></div></div>';
document.body.appendChild(chronoChargeUI);
const chronoOverlay = document.createElement('div');
chronoOverlay.className = 'chrono-overlay';
document.body.appendChild(chronoOverlay);
const domainHud = document.createElement('div');
domainHud.className = 'domain-hud';
domainHud.innerHTML = '<div class="domain-label">DOMAIN 0% | G</div><div class="domain-track"><div class="domain-fill"></div></div>';
document.body.appendChild(domainHud);
const domainOverlay = document.createElement('div');
domainOverlay.className = 'domain-overlay';
document.body.appendChild(domainOverlay);

// 4. יצירת תפריט ה-F הראשי
const menuDiv = document.createElement('div');
menuDiv.id = 'jujutsuMenu';
menuDiv.className = 'radial-ability-menu';
menuDiv.innerHTML = `
    <h2>Equip Style (F)</h2>
    <button class="ability-btn" onclick="selectStyle('Atomic')">Atomic Set</button>
    <button class="ability-btn" onclick="selectStyle('Cloning')">Cloning Set</button>
    <button class="ability-btn" onclick="selectStyle('DestructiveShapes')">Destructive Shapes</button>
    <button class="ability-btn" onclick="selectStyle('CursedAnimals')">Cursed Animals </button>
    <button class="ability-btn" onclick="selectStyle('Explosion')">Explosion Set</button>
    <button class="ability-btn" onclick="selectStyle('Chrono')">Chrono Set</button>
`;
document.body.appendChild(menuDiv);

// UI - מד חיים לשחקן
const playerHealthUI = document.createElement('div');
playerHealthUI.style.position = 'absolute';
playerHealthUI.style.bottom = '20px';
playerHealthUI.style.left = '20px';
playerHealthUI.style.color = '#ff3333';
playerHealthUI.style.fontSize = '24px';
playerHealthUI.style.fontFamily = 'monospace';
playerHealthUI.style.fontWeight = 'bold';
playerHealthUI.style.textShadow = '1px 1px 2px #000';
playerHealthUI.style.background = 'linear-gradient(135deg, #322b24ef, #1a1d19ef)';
playerHealthUI.style.border = '1px solid #bba06a';
playerHealthUI.style.borderRadius = '8px';
playerHealthUI.style.padding = '10px 14px';
playerHealthUI.style.color = '#f2b4a1';
playerHealthUI.style.fontSize = '16px';
playerHealthUI.style.fontFamily = 'Georgia, serif';
playerHealthUI.innerText = "PLAYER HEALTH: 100";
document.body.appendChild(playerHealthUI);

// מערכת מגן
let consecutiveDodges = 0;
let shieldActive = false;
let shieldAmount = 0;
let shieldTimer = 0;

const shieldUI = document.createElement('div');
shieldUI.style.position = 'absolute';
shieldUI.style.bottom = '20px';
shieldUI.style.left = '320px'; 
shieldUI.style.color = '#00ffff';
shieldUI.style.fontSize = '24px';
shieldUI.style.fontFamily = 'monospace';
shieldUI.style.fontWeight = 'bold';
shieldUI.style.textShadow = '1px 1px 2px #000';
shieldUI.style.display = 'none';
document.body.appendChild(shieldUI);

function activateDodgeShield() {
    if (shieldActive) return;
    shieldActive = true;
    shieldAmount = 10;
    shieldTimer = Date.now() + 20000;
    shieldUI.innerText = "SHIELD: " + shieldAmount;
    shieldUI.style.display = 'block';
    showTemporaryText("SHIELD ACTIVATED!", "#00ffff", 40, 1500);
}

// אלמנט למסך אדום בזמן מוות
const deathOverlay = document.createElement('div');
deathOverlay.style.position = 'fixed';
deathOverlay.style.top = '0';
deathOverlay.style.left = '0';
deathOverlay.style.width = '100vw';
deathOverlay.style.height = '100vh';
deathOverlay.style.backgroundColor = 'rgba(255, 0, 0, 0.4)'; 
deathOverlay.style.display = 'none'; 
deathOverlay.style.pointerEvents = 'none'; 
deathOverlay.style.zIndex = '99999';
document.body.appendChild(deathOverlay);

// אלמנט טקסט
const milkText = document.createElement('div');
milkText.style.position = 'absolute';
milkText.style.top = '15%';
milkText.style.left = '50%';
milkText.style.transform = 'translate(-50%, -50%)';
milkText.style.color = '#ffffff';
milkText.style.fontSize = '16px';
milkText.style.fontFamily = 'system-ui, sans-serif';
milkText.style.fontWeight = '600';
milkText.style.display = 'none';
milkText.style.pointerEvents = 'none';
milkText.style.textShadow = '0 1px 3px #0009';
milkText.style.zIndex = '10001';
milkText.style.padding = '8px 14px';
milkText.style.border = '1px solid #ffffff30';
milkText.style.borderRadius = '12px';
milkText.style.background = 'rgba(20, 25, 28, 0.88)';
milkText.style.boxShadow = '0 8px 24px #0004';
milkText.style.letterSpacing = '0.01em';
milkText.style.maxWidth = '80vw';
milkText.style.textAlign = 'center';
milkText.setAttribute('role', 'status');
milkText.setAttribute('aria-live', 'polite');
document.body.appendChild(milkText);

// מערכת חלקיקים 
let particles = [];
let attackEffects = [];
function createExplosion(pos, color, count = 20, size = 0.15) {
    for (let i = 0; i < count; i++) {
        const pGeo = new THREE.SphereGeometry(size, 6, 6);
        const pMat = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
        const p = new THREE.Mesh(pGeo, pMat);
        p.position.copy(pos);
        p.userData = {
            vx: (Math.random() - 0.5) * 0.3,
            vy: (Math.random() - 0.5) * 0.3 + 0.1,
            vz: (Math.random() - 0.5) * 0.3,
            life: 30 + Math.random() * 20
        };
        scene.add(p);
        particles.push(p);
    }
}

function showMeleeArc() {
    const material = new THREE.MeshBasicMaterial({
        color: 0xa43cff,
        transparent: true, opacity: 0.8, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, depthWrite: false
    });
    const arc = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.18, 32, 1, 0, Math.PI * 0.8), material);
    arc.rotation.set(-Math.PI / 2, 0, -player.rotation.y - Math.PI * 0.1);
    arc.position.copy(player.position);
    arc.position.y += 0.7;
    arc.userData.expires = Date.now() + 220;
    scene.add(arc);
    attackEffects.push(arc);
}

// ==========================================
// 2. מערכת מצלמה חופשית + זום למצלמה + זווית אנכית
// ==========================================
let cameraYaw = 0; 
let cameraPitch = 0;
let currentCameraRadius = 5.5; 
const cameraMaxRadius = 30;  
const cameraMinRadius = 4.5;

window.addEventListener('contextmenu', e => e.preventDefault()); 

window.addEventListener('click', () => {
    if(!isFMenuOpen) renderer.domElement.requestPointerLock();
});

window.addEventListener('mousemove', (event) => {
    if (document.pointerLockElement === renderer.domElement && !isWritingDeathNote) {
        cameraYaw -= event.movementX * 0.003; 
        cameraPitch -= event.movementY * 0.003;
        cameraPitch = Math.max(-0.1, Math.min(Math.PI / 3, cameraPitch));
    }
});

window.addEventListener('wheel', (event) => {
    if (document.pointerLockElement === renderer.domElement && !isFMenuOpen) {
        currentCameraRadius += event.deltaY * 0.015;
        
        currentCameraRadius = Math.max(cameraMinRadius, Math.min(cameraMaxRadius, currentCameraRadius));
    }
});


const styleInfo = {
    None: { color: '#c9ab73', names: ['Empty', 'Empty', 'Empty', 'Empty'] },
    Explosion: { color: '#ff9869', names: ['Explosion Blast', 'Stop Command', 'FAAAAA', 'Dragon Crack'] },
    Atomic: { color: '#c58aff', names: ['Atomic Attack', 'Purple Sword', 'Teleport Closest', 'Purple Circle'] },
    Cloning: { color: '#75d9f4', names: ['Spawn Clone', 'Equip Swords', 'Energy Ball', 'Sharingan'] },
    DestructiveShapes: { color: '#f37db7', names: ['Cube Power', 'Damage Aura', 'Triangle Target', 'Knockback Arrow'] },
    CursedAnimals: { color: '#ddc27c', names: ['4 Cows', '2 Dogs', 'Giant Bird', 'White Monster'] },
    Chrono: {
        color: '#83e9ff',
        names: ['Time Dash', 'Freeze Slam', 'Time Throw', 'Slow World'],
        hints: [
            'Press 1, hold left mouse to charge up to 20 units, then release. Enemies in the path freeze for 5 seconds.',
            'Freeze nearby enemies until they are hit.',
            'Throw an unfrozen enemy in front up to 20 units; enemies in the path freeze for 5 seconds.',
            'Slow the world to 10% and move 25% faster for 15 seconds.'
        ]
    }
};

function refreshStyleHud(now = Date.now()) {
    const info = domain ? domainDefinitions[domain.style] : styleInfo[activeStyle];
    const hudText = domain ? domainDefinitions[domain.style].name : 'Active Style: ' + activeStyle;
    if (hudDiv.textContent !== hudText) hudDiv.textContent = hudText;
    if (barDiv.style.getPropertyValue('--accent') !== info.color) barDiv.style.setProperty('--accent', info.color);
    const active = activeStyle === 'Atomic' ? [isAtomicAttacking, purpleSwordActive, false, false]
        : activeStyle === 'Cloning' ? [clones.length > 0, cloningSwordsEquipped, false, isSharinganActive]
        : activeStyle === 'DestructiveShapes' ? [isZAttacking, isAuraActive, isTriangleMode, isArrowMode]
        : activeStyle === 'CursedAnimals' ? [activeCows.length > 0, activeDogs.length > 0, isRidingBird, !!activeWhiteMonster]
        : activeStyle === 'Chrono' ? [!!chronoAim || !!chronoDash, false, !!chronoThrow, chronoSlowUntil > performance.now()]
        : [false, false, false, false];
    for (let i = 1; i <= 4; i++) {
        const remaining = domain ? Math.max(0, domain.cooldowns[i - 1] - performance.now())
            : cooldownTimers[activeStyle] ? Math.max(0, cooldownTimers[activeStyle][i] - now) : 0;
        const maximum = domain ? info.abilities[i - 1].cooldown : cooldownMaxes[activeStyle] ? cooldownMaxes[activeStyle][i] : 0;
        const elements = abilitySlots[i - 1];
        const state = String(!domain && active[i - 1]);
        const timer = !domain && activeStyle === 'Chrono' && i === 4 && active[3]
            ? Math.ceil((chronoSlowUntil - performance.now()) / 1000) + 's'
            : remaining ? Math.ceil(remaining / 1000) + 's' : !domain && active[i - 1] ? 'ON' : '';
        const height = maximum ? (remaining / maximum * 100) + '%' : '0%';
        const name = domain ? info.abilities[i - 1].name : info.names[i - 1];
        const hint = domain ? info.abilities[i - 1].hint : info.hints ? info.hints[i - 1] : name;
        if (elements.name.textContent !== name) elements.name.textContent = name;
        if (elements.slot.title !== hint) elements.slot.title = hint;
        if (elements.slot.dataset.active !== state) elements.slot.dataset.active = state;
        if (elements.overlay.style.height !== height) elements.overlay.style.height = height;
        if (elements.timer.textContent !== timer) elements.timer.textContent = timer;
    }
    refreshDomainHud();
}

function selectStyle(styleName) {
    if (!Object.prototype.hasOwnProperty.call(styleInfo, styleName) || styleName === 'None') {
        throw new Error('Unknown style: ' + styleName);
    }
    if (styleName !== activeStyle) {
        endDomain();
        deactivateStyle(activeStyle);
        activeStyle = styleName;
        refreshStyleHud();
    }
    if (isFMenuOpen) toggleFMenu();
}

function animateSlotPress(slotId) {
    const slot = document.getElementById(slotId);
    if (slot) {
        slot.classList.remove('pressed');
        void slot.offsetWidth;
        slot.classList.add('pressed');
    }
}

function toggleFMenu() {
    const menu = document.getElementById('jujutsuMenu');
    isFMenuOpen = !isFMenuOpen;
    
    if (isFMenuOpen) {
        if (activeStyle === 'Chrono') cancelChronoAim();
        menu.style.display = 'block';
        document.exitPointerLock(); 
    } else {
        menu.style.display = 'none';
        if (typeof renderer !== 'undefined' && renderer.domElement) {
            renderer.domElement.requestPointerLock(); 
        }
    }
}

// ==========================================
// 3. פונקציות לייצור דמויות
// ==========================================
function createHuman(shirtColor, pantsColor, hasHair = false) {
    const group = new THREE.Group();
    const torsoGeo = new THREE.BoxGeometry(1, 1.2, 0.6);
    const torsoMat = new THREE.MeshStandardMaterial({ color: shirtColor });
    const torso = new THREE.Mesh(torsoGeo, torsoMat);
    torso.position.y = 0.6; 
    group.add(torso);

    const headGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xffcc99 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 1.5; 
    group.add(head);

    if (hasHair) {
        const hairGeo = new THREE.BoxGeometry(0.65, 0.15, 0.65);
        const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2b1a });
        const hair = new THREE.Mesh(hairGeo, hairMat);
        hair.position.y = 0.35;
        head.add(hair);

        const fringeGeo = new THREE.BoxGeometry(0.65, 0.15, 0.1);
        const fringe = new THREE.Mesh(fringeGeo, hairMat);
        fringe.position.set(0, 0.25, 0.35);
        head.add(fringe);
    }

    const legGeo = new THREE.BoxGeometry(0.35, 0.8, 0.4);
    const legMat = new THREE.MeshStandardMaterial({ color: pantsColor });
    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.position.set(-0.25, -0.4, 0); 
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.25, -0.4, 0); 
    group.add(rightLeg);

    const armGeo = new THREE.BoxGeometry(0.3, 1, 0.3);
    const armMat = new THREE.MeshStandardMaterial({ color: shirtColor });
    const leftArm = new THREE.Mesh(armGeo, armMat);
    leftArm.position.set(-0.7, 0.5, 0); 
    group.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, armMat);
    rightArm.position.set(0.7, 0.5, 0); 
    group.add(rightArm);

    group.userData = { torso, head, leftLeg, rightLeg, leftArm, rightArm, shirtColor };
    return group;
}

function createCow() {
    const cowGroup = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(3.0, 2.2, 2.2);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.1; cowGroup.add(body);

    const spotGeo = new THREE.BoxGeometry(0.8, 0.8, 0.05);
    const spotMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
    const spot1 = new THREE.Mesh(spotGeo, spotMat); spot1.position.set(0.6, 1.5, 1.11); cowGroup.add(spot1);
    const spot2 = new THREE.Mesh(spotGeo, spotMat); spot2.position.set(-0.8, 0.7, -1.11); cowGroup.add(spot2);

    const headGeo = new THREE.BoxGeometry(1.3, 1.3, 1.3);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.set(1.8, 1.7, 0); cowGroup.add(head);

    const snoutGeo = new THREE.BoxGeometry(0.6, 0.7, 1.0);
    const snoutMat = new THREE.MeshStandardMaterial({ color: 0xffaaaa });
    const snout = new THREE.Mesh(snoutGeo, snoutMat);
    snout.position.set(2.4, 1.4, 0); cowGroup.add(snout);

    const legGeo = new THREE.BoxGeometry(0.6, 1.4, 0.6);
    const legMat = new THREE.MeshStandardMaterial({ color: 0xdddddd });
    const lLeg1 = new THREE.Mesh(legGeo, legMat); lLeg1.position.set(1.0, -0.2, 0.8); cowGroup.add(lLeg1);
    const rLeg1 = new THREE.Mesh(legGeo, legMat); rLeg1.position.set(1.0, -0.2, -0.8); cowGroup.add(rLeg1);
    const lLeg2 = new THREE.Mesh(legGeo, legMat); lLeg2.position.set(-1.0, -0.2, 0.8); cowGroup.add(lLeg2);
    const rLeg2 = new THREE.Mesh(legGeo, legMat); rLeg2.position.set(-1.0, -0.2, -0.8); cowGroup.add(rLeg2);

    cowGroup.scale.set(1.1, 1.1, 1.1); 
    return cowGroup;
}

function createDog() {
    const group = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(0.8, 0.5, 1.2);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x5c4033 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.5; group.add(body);
    const headGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.set(0, 0.8, 0.7); group.add(head);
    const legGeo = new THREE.BoxGeometry(0.2, 0.5, 0.2);
    const leg1 = new THREE.Mesh(legGeo, bodyMat); leg1.position.set(0.3, 0.25, 0.5); group.add(leg1);
    const leg2 = new THREE.Mesh(legGeo, bodyMat); leg2.position.set(-0.3, 0.25, 0.5); group.add(leg2);
    const leg3 = new THREE.Mesh(legGeo, bodyMat); leg3.position.set(0.3, 0.25, -0.5); group.add(leg3);
    const leg4 = new THREE.Mesh(legGeo, bodyMat); leg4.position.set(-0.3, 0.25, -0.5); group.add(leg4);
    return group;
}

function createBird() {
    const group = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(1.5, 1, 2);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    group.add(body);
    const wingGeo = new THREE.BoxGeometry(5, 0.1, 1.5);
    const wing = new THREE.Mesh(wingGeo, bodyMat);
    wing.position.y = 0.5; group.add(wing);
    const beakGeo = new THREE.ConeGeometry(0.3, 0.8, 4);
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xffaa00 });
    const beak = new THREE.Mesh(beakGeo, beakMat);
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.2, 1.2); group.add(beak);
    return group;
}

function createWhiteMonster() {
    const group = createHuman(0xffffff, 0xffffff, false);
    // Adjusted scale significantly so it looks like a real giant monster
    group.scale.set(4.5, 4.5, 4.5);
    group.userData.nextAttack = 0;
    return group;
}

function spawnMonsterRock(startPos, targetNPC) {
    const geo = new THREE.SphereGeometry(0.6, 8, 8);
    const mat = new THREE.MeshStandardMaterial({ color: 0x666666 });
    const rock = new THREE.Mesh(geo, mat);
    rock.position.copy(startPos); rock.position.y = 0.2; 
    scene.add(rock);
    monsterRocks.push({ mesh: rock, target: targetNPC, expire: Date.now() + 5000 });
}

const weaponAssets = {
    atomic: {
        model: 'assets/weapons/atomic/source/A_Nautilia.fbx',
        textures: {
            map: 'assets/weapons/atomic/textures/M_Nautilia_Albedo.png',
            normalMap: 'assets/weapons/atomic/textures/M_Nautilia_Normal.png',
            roughnessMap: 'assets/weapons/atomic/textures/M_Nautilia_Roughness.png',
            metalnessMap: 'assets/weapons/atomic/textures/M_Nautilia_Metallic.png'
        },
        length: 1.5, grip: 0.1, rotation: 0, color: 0xd8b4ff,
        fallbackColor: 0x8a2be2, waiting: new Set(), template: null
    },
    kunai: {
        model: 'assets/weapons/kunai/model/model.dae',
        textures: {
            map: 'assets/weapons/kunai/model/textures/lambert1_albedo.jpg',
            normalMap: 'assets/weapons/kunai/model/textures/lambert1_normal.png',
            roughnessMap: 'assets/weapons/kunai/model/textures/lambert1_roughness.jpg',
            metalnessMap: 'assets/weapons/kunai/model/textures/lambert1_metallic.jpg',
            aoMap: 'assets/weapons/kunai/model/textures/lambert1_AO.jpg'
        },
        length: 1.1, grip: 0.1, rotation: Math.PI, color: 0xffffff,
        fallbackColor: 0xaaaaaa, waiting: new Set(), template: null
    },
    ice: {
        model: 'assets/weapons/ice/source/Ice%20Sword_lp.fbx',
        textures: {
            map: 'assets/weapons/ice/textures/New_Sword_lp_UV_BaseColor.png',
            roughnessMap: 'assets/weapons/ice/textures/New_Sword_lp_UV_Roughness.png',
            metalnessMap: 'assets/weapons/ice/textures/New_Sword_lp_UV_Metallic.png',
            emissiveMap: 'assets/weapons/ice/textures/New_Sword_lp_UV_Emissive.png'
        },
        length: 1.5, grip: 0.12, rotation: -Math.PI / 2, color: 0xffffff,
        fallbackColor: 0xaaaaaa, waiting: new Set(), template: null
    }
};

function installWeaponModel(holder, asset) {
    const placeholder = holder.userData.weaponPlaceholder;
    if (placeholder) {
        holder.remove(placeholder);
        placeholder.geometry.dispose();
        placeholder.material.dispose();
        holder.userData.weaponPlaceholder = null;
    }
    holder.add(asset.template.clone(true));
}

function createWeapon(key) {
    const asset = weaponAssets[key];
    if (!asset) throw new Error(`Unknown weapon model: ${key}`);
    const holder = new THREE.Group();
    const placeholder = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, asset.length, 0.1),
        new THREE.MeshStandardMaterial({ color: asset.fallbackColor })
    );
    placeholder.position.y = asset.length * 0.4;
    holder.add(placeholder);
    holder.userData.weaponKey = key;
    holder.userData.weaponPlaceholder = placeholder;
    if (asset.template) installWeaponModel(holder, asset);
    else asset.waiting.add(holder);
    return holder;
}

function releaseWeapon(holder) {
    const asset = weaponAssets[holder.userData.weaponKey];
    if (!asset) throw new Error('Cannot release an unknown weapon.');
    asset.waiting.delete(holder);
    const placeholder = holder.userData.weaponPlaceholder;
    if (placeholder) {
        placeholder.geometry.dispose();
        placeholder.material.dispose();
        holder.userData.weaponPlaceholder = null;
    }
    if (holder.parent) holder.parent.remove(holder);
}

function setHumanoidSwordGrip(sword) {
    sword.rotation.set(1.46, 0, -0.47);
}

function loadWeaponAssets() {
    if (typeof THREE.FBXLoader !== 'function' || typeof THREE.ColladaLoader !== 'function' || typeof fflate === 'undefined') {
        const message = 'Could not load weapon models: required 3D loaders are unavailable.';
        console.error(message);
        showTemporaryText(message, '#ffaaaa', 30, 8000);
        return;
    }
    for (const [key, asset] of Object.entries(weaponAssets)) {
        const manager = new THREE.LoadingManager();
        manager.setURLModifier((url) => {
            const filename = decodeURIComponent(url.split('/').pop());
            if (key === 'atomic' && /^M_Nautilia_/.test(filename)) {
                return 'assets/weapons/atomic/textures/' + encodeURIComponent(filename);
            }
            if (key === 'ice' && url.endsWith('/source/.')) return asset.textures.map;
            return url;
        });
        const modelLoader = key === 'kunai' ? new THREE.ColladaLoader(manager) : new THREE.FBXLoader(manager);
        const textureLoader = new THREE.TextureLoader(manager);
        const modelPromise = new Promise((resolve, reject) => {
            modelLoader.load(asset.model, resolve, undefined, reject);
        });
        const textureEntries = Object.entries(asset.textures);
        const texturePromises = textureEntries.map(([, url]) => new Promise((resolve, reject) => {
            textureLoader.load(url, resolve, undefined, reject);
        }));
        Promise.all([modelPromise, ...texturePromises]).then(([loaded, ...textures]) => {
            const model = loaded.scene || loaded;
            const maps = {};
            textureEntries.forEach(([name], index) => {
                maps[name] = textures[index];
                if (name === 'map' || name === 'emissiveMap') maps[name].encoding = THREE.sRGBEncoding;
            });
            const material = new THREE.MeshStandardMaterial({
                ...maps, color: asset.color, roughness: 1, metalness: 1,
                emissive: key === 'ice' ? 0x6688bb : key === 'atomic' ? 0x16082c : 0x000000,
                side: THREE.DoubleSide
            });
            let meshCount = 0;
            model.traverse((object) => {
                if (!object.isMesh) return;
                meshCount++;
                if (maps.aoMap && object.geometry.attributes.uv && !object.geometry.attributes.uv2) {
                    object.geometry.setAttribute('uv2', object.geometry.attributes.uv);
                }
                object.material = material;
            });
            const oriented = new THREE.Group();
            oriented.add(model);
            oriented.rotation.z = asset.rotation;
            oriented.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(oriented);
            const size = box.getSize(new THREE.Vector3());
            if (!meshCount || !Number.isFinite(size.y) || size.y <= 0) {
                throw new Error(`Invalid geometry for ${key} weapon.`);
            }
            const center = box.getCenter(new THREE.Vector3());
            const scale = asset.length / size.y;
            oriented.scale.setScalar(scale);
            oriented.position.set(-center.x * scale, -(box.min.y + size.y * asset.grip) * scale, -center.z * scale);
            asset.template = new THREE.Group();
            asset.template.add(oriented);
            asset.waiting.forEach(holder => installWeaponModel(holder, asset));
            asset.waiting.clear();
        }).catch((error) => {
            const message = `Could not load ${key} weapon model. Check the game assets and local server.`;
            console.error(message, error);
            showTemporaryText(message, '#ffaaaa', 30, 8000);
        });
    }
}

function createBandit() {
    const bandit = createHuman(0x442222, 0x111111, false);
    
    // כובע בנדיט
    const hatBrimGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.05, 16);
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
    const brim = new THREE.Mesh(hatBrimGeo, hatMat);
    brim.position.y = 0.35;
    bandit.userData.head.add(brim);
    
    const hatTopGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.4, 16);
    const top = new THREE.Mesh(hatTopGeo, hatMat);
    top.position.y = 0.55;
    bandit.userData.head.add(top);

    // חרב בנדיט
    const sword = createWeapon('ice');
    sword.position.set(0, -0.5, 0.4);
    sword.rotation.x = Math.PI / 2;
    bandit.userData.rightArm.add(sword);

    return bandit;
}

// אתחול השחקן
let playerHealth = 100;
let playerKnockback = new THREE.Vector3();
let playerBurnTimer = 0;
let lastBurnTime = 0;

const playerRigKeys = ['hips', 'torso', 'head', 'leftLeg', 'rightLeg', 'leftKnee', 'rightKnee', 'leftArm', 'rightArm', 'leftForearm', 'rightForearm', 'leftHand', 'rightHand'];
const humanoidBoneNames = {
    hips: 'J_Bip_C_Hips',
    torso: 'J_Bip_C_Chest',
    head: 'J_Bip_C_Head',
    leftLeg: 'J_Bip_L_UpperLeg',
    rightLeg: 'J_Bip_R_UpperLeg',
    leftKnee: 'J_Bip_L_LowerLeg',
    rightKnee: 'J_Bip_R_LowerLeg',
    leftArm: 'J_Bip_L_UpperArm',
    rightArm: 'J_Bip_R_UpperArm',
    leftForearm: 'J_Bip_L_LowerArm',
    rightForearm: 'J_Bip_R_LowerArm',
    leftHand: 'J_Bip_L_Hand',
    rightHand: 'J_Bip_R_Hand'
};

function collectBlinkTargets(avatar) {
    const targets = [];
    avatar.traverse((object) => {
        if (!object.morphTargetDictionary || !object.morphTargetInfluences) return;
        const index = object.morphTargetDictionary.Fcl_EYE_Close;
        if (index !== undefined) targets.push({ influences: object.morphTargetInfluences, index });
    });
    return targets;
}

function updateBlinkTargets(targets, elapsed, offset) {
    const phase = (elapsed + offset) % 4.7;
    const blink = Math.max(0, 1 - Math.abs(phase - 0.11) / 0.11);
    targets.forEach(target => { target.influences[target.index] = blink; });
}

function applyCombatPose(pose, weapon, type, progress) {
    const t = THREE.MathUtils.clamp(progress / Math.PI, 0, 1);
    const ease = THREE.MathUtils.smoothstep;
    const windup = ease(t, 0, 0.18) * (1 - ease(t, 0.18, 0.48));
    const strike = ease(t, 0.18, 0.48) * (1 - ease(t, 0.65, 1));
    const side = type === 1 ? -1 : 1;
    if (weapon) {
        pose.hips.y += side * (windup * 0.15 - strike * 0.16);
        pose.torso.y += side * (windup * 0.38 - strike * 0.5);
        pose.torso.x += windup * 0.08 + strike * 0.13;
        pose.head.y -= side * (windup * 0.12 - strike * 0.12);
        pose.rightArm.x += windup * 0.65 - strike * (type === 2 ? 1.65 : 1.15);
        pose.rightArm.z += side * (windup * 0.25 - strike * 0.28);
        pose.rightForearm.z += windup * 0.34 - strike * 0.2;
        pose.rightHand.y += side * (windup * 0.25 - strike * 0.32);
        pose.leftArm.x -= strike * 0.25;
        pose.leftKnee.x += strike * 0.16;
    } else if (type === 2) {
        pose.hips.y -= windup * 0.18 - strike * 0.22;
        pose.torso.x -= windup * 0.12 + strike * 0.15;
        pose.torso.y += windup * 0.22 - strike * 0.25;
        pose.rightLeg.x += windup * 0.38 - strike * 1.15;
        pose.rightKnee.x += windup * 0.7 + strike * 0.18;
        pose.leftKnee.x += strike * 0.18;
        pose.leftArm.x -= strike * 0.3;
        pose.rightArm.x += strike * 0.25;
    } else {
        const arm = type === 0 ? 'right' : 'left';
        const other = type === 0 ? 'left' : 'right';
        pose.hips.y += side * (windup * 0.16 - strike * 0.2);
        pose.torso.y += side * (windup * 0.3 - strike * 0.4);
        pose.torso.x += strike * 0.12;
        pose.head.y -= side * (windup * 0.1 - strike * 0.14);
        pose[arm + 'Arm'].x += windup * 0.45 - strike * 1.35;
        pose[arm + 'Arm'].z += side * (windup * 0.12 - strike * 0.2);
        pose[arm + 'Forearm'].z += side * (windup * 0.45 - strike * 0.12);
        pose[other + 'Arm'].x -= strike * 0.2;
        pose[other + 'Knee'].x += strike * 0.15;
    }
}

function applyHitReaction(pose, elapsed) {
    const amount = Math.sin(Math.PI * THREE.MathUtils.clamp(elapsed / 0.35, 0, 1));
    pose.torso.x -= amount * 0.3;
    pose.head.x += amount * 0.22;
    pose.leftArm.x += amount * 0.22;
    pose.rightArm.x += amount * 0.22;
    pose.leftKnee.x += amount * 0.12;
    pose.rightKnee.x += amount * 0.12;
}

const playerAvatarHeight = 2.8;
const playerFeetOffset = -0.8;
const player = new THREE.Group();
playerRigKeys.forEach((key) => {
    const placeholder = new THREE.Group();
    player.add(placeholder);
    player.userData[key] = placeholder;
});
player.position.set(0, 1.05, 0);
scene.add(player);

const playerAvatarStatus = document.createElement('div');
playerAvatarStatus.setAttribute('role', 'status');
playerAvatarStatus.setAttribute('aria-live', 'polite');
playerAvatarStatus.style.position = 'fixed';
playerAvatarStatus.style.top = '50%';
playerAvatarStatus.style.left = '50%';
playerAvatarStatus.style.transform = 'translate(-50%, -50%)';
playerAvatarStatus.style.padding = '12px 18px';
playerAvatarStatus.style.background = 'rgba(0, 0, 0, 0.8)';
playerAvatarStatus.style.color = '#fff';
playerAvatarStatus.style.font = '16px Arial, sans-serif';
playerAvatarStatus.style.zIndex = '10000';
playerAvatarStatus.innerText = 'Loading player avatar...';
document.body.appendChild(playerAvatarStatus);

function loadPlayerAvatar() {
    if (typeof THREE.GLTFLoader !== 'function') {
        const message = 'Could not load player avatar: GLTFLoader is unavailable.';
        console.error(message);
        playerAvatarStatus.innerText = message;
        return;
    }

    const loader = new THREE.GLTFLoader();
    loader.load('assets/re-soul-pro.vrm', (gltf) => {
        const avatar = gltf.scene;
        avatar.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(avatar);
        const size = bounds.getSize(new THREE.Vector3());
        if (!Number.isFinite(size.y) || size.y <= 0) {
            const message = 'Could not load player avatar: the model has invalid dimensions.';
            console.error(message, size);
            playerAvatarStatus.innerText = message;
            return;
        }

        const scale = playerAvatarHeight / size.y;
        const center = bounds.getCenter(new THREE.Vector3());
        avatar.scale.setScalar(scale);
        avatar.position.set(-center.x * scale, playerFeetOffset - bounds.min.y * scale, -center.z * scale);

        const bones = {};
        const missingBones = [];
        Object.keys(humanoidBoneNames).forEach((key) => {
            bones[key] = avatar.getObjectByName(humanoidBoneNames[key]);
            if (!bones[key]) missingBones.push(humanoidBoneNames[key]);
        });
        if (missingBones.length) {
            const message = `Could not load player avatar: missing bones (${missingBones.join(', ')}).`;
            console.error(message);
            playerAvatarStatus.innerText = message;
            return;
        }

        bones.torso.rotation.set(0, 0, 0);
        bones.leftArm.rotation.set(0, 0, -1.05);
        bones.rightArm.rotation.set(0, 0, 1.05);
        bones.leftForearm.rotation.set(0, 0, -0.18);
        bones.rightForearm.rotation.set(0, 0, 0.18);
        bones.leftLeg.rotation.set(0, 0, 0);
        bones.rightLeg.rotation.set(0, 0, 0);

        const oldRightArm = player.userData.rightArm;
        const oldRightHand = player.userData.rightHand;
        const handAttachments = oldRightArm.children.concat(oldRightHand.children);
        playerRigKeys.forEach((key) => player.remove(player.userData[key]));
        Object.assign(player.userData, bones);
        playerAnimation.captureRestPose();
        playerAnimation.blinkTargets = collectBlinkTargets(avatar);

        player.add(avatar);
        handAttachments.forEach((attachment) => bones.rightHand.add(attachment));
        if (typeof deathNotebook !== 'undefined') {
            deathNotebook.position.set(0, 0, 0.1);
        }
        if (purpleSword) {
            purpleSword.position.set(0, 0, 0.15);
            setHumanoidSwordGrip(purpleSword);
        }

        const glowMaterials = new Set();
        avatar.traverse((object) => {
            if (!object.isMesh || !object.material) return;
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => {
                if (material.emissive && typeof material.emissive.setHex === 'function') {
                    glowMaterials.add(material);
                }
            });
        });
        player.userData.glowMaterials = Array.from(glowMaterials);
        playerAvatarStatus.style.display = 'none';
    }, (event) => {
        if (event.lengthComputable && event.total > 0) {
            playerAvatarStatus.innerText = `Loading player avatar... ${Math.round((event.loaded / event.total) * 100)}%`;
        }
    }, (error) => {
        const message = 'Could not load player avatar. Check the local server and assets/re-soul-pro.vrm.';
        console.error(message, error);
        playerAvatarStatus.innerText = message;
    });
}
loadPlayerAvatar();

const playerAnimation = {
    abilityPoses: new Map(),
    walkPhase: 0,
    movementWeight: 0,
    elapsed: 0,
    lastFrame: performance.now(),
    rest: null,
    blinkTargets: [],
    hitAt: -Infinity,

    captureRestPose() {
        this.rest = {};
        for (const bone of playerRigKeys) {
            const rotation = player.userData[bone].rotation;
            this.rest[bone] = { x: rotation.x, y: rotation.y, z: rotation.z };
        }
    },

    validatePose(pose) {
        if (!pose || typeof pose !== 'object' || Array.isArray(pose)) {
            throw new TypeError('An ability pose must be a bone rotation object.');
        }
        for (const [bone, rotation] of Object.entries(pose)) {
            if (!playerRigKeys.includes(bone) || !rotation || typeof rotation !== 'object' || Array.isArray(rotation)) {
                throw new TypeError(`Invalid ability pose bone: ${bone}`);
            }
            for (const [axis, value] of Object.entries(rotation)) {
                if (!['x', 'y', 'z'].includes(axis) || !Number.isFinite(value)) {
                    throw new TypeError(`Invalid ability pose rotation: ${bone}.${axis}`);
                }
            }
        }
    },

    // Rotations are absolute radians; a function receives elapsed seconds and returns a pose.
    // Later layers override matching axes only. Clear persistent layers when an ability ends.
    // Example: playerAnimation.setAbilityPose('wave', t => ({ rightArm: { x: Math.sin(t * 5) } }), 1.5);
    setAbilityPose(name, pose, duration = null) {
        if (typeof name !== 'string' || !name || (typeof pose !== 'function' && (!pose || typeof pose !== 'object'))) {
            throw new TypeError('An ability pose requires a name and a bone rotation object or function.');
        }
        if (duration !== null && (!Number.isFinite(duration) || duration <= 0)) {
            throw new TypeError('Ability pose duration must be a positive number of seconds.');
        }
        if (typeof pose !== 'function') this.validatePose(pose);
        this.abilityPoses.delete(name);
        this.abilityPoses.set(name, { pose, duration, elapsed: 0 });
    },

    clearAbilityPose(name) {
        this.abilityPoses.delete(name);
    },

    update(moving, grounded, sprinting, attack, charge) {
        const now = performance.now();
        const delta = Math.min((now - this.lastFrame) / 1000, 0.05);
        this.lastFrame = now;
        if (!this.rest) return;
        this.elapsed += delta;
        updateBlinkTargets(this.blinkTargets, this.elapsed, 0);
        const targetMovement = moving && grounded ? 1 : 0;
        this.movementWeight += (targetMovement - this.movementWeight) * (1 - Math.exp(-7 * delta));
        if (this.movementWeight > 0.001) this.walkPhase += delta * (sprinting ? 10 : 7);
        const stride = Math.sin(this.walkPhase) * this.movementWeight;
        const step = Math.cos(this.walkPhase * 2) * this.movementWeight;
        const breathing = Math.sin(this.elapsed * 1.8);
        const idleSway = Math.sin(this.elapsed * 0.8);
        const pose = {};
        for (const bone of playerRigKeys) pose[bone] = { ...this.rest[bone] };
        pose.hips.z += stride * 0.035 + idleSway * 0.012;
        pose.hips.y += stride * 0.04;
        pose.torso.x += 0.025 * breathing + this.movementWeight * (sprinting ? 0.12 : 0.04);
        pose.torso.y -= stride * 0.08;
        pose.torso.z -= stride * 0.025 + idleSway * 0.015;
        pose.head.x -= 0.015 * breathing;
        pose.head.z += stride * 0.025 + idleSway * 0.018;
        pose.leftLeg.x += stride * 0.55;
        pose.rightLeg.x -= stride * 0.55;
        pose.leftKnee.x += Math.max(0, -stride) * 0.55;
        pose.rightKnee.x += Math.max(0, stride) * 0.55;
        pose.leftArm.x -= stride * 0.45;
        pose.rightArm.x += stride * 0.45;
        pose.leftArm.z += breathing * 0.04;
        pose.rightArm.z -= breathing * 0.04;
        pose.leftArm.x += idleSway * 0.04;
        pose.rightArm.x -= idleSway * 0.04;
        pose.leftForearm.z -= this.movementWeight * 0.12 + step * 0.03;
        pose.rightForearm.z += this.movementWeight * 0.12 + step * 0.03;
        pose.head.y += idleSway * 0.025 - stride * 0.025;
        pose.hips.x += step * 0.025;
        if (!grounded) {
            pose.leftLeg.x = 0.2;
            pose.rightLeg.x = -0.2;
            pose.leftKnee.x = 0.25;
            pose.rightKnee.x = 0.4;
            pose.leftArm.z = -0.85;
            pose.rightArm.z = 0.85;
        }
        if (attack) {
            applyCombatPose(pose, purpleSwordActive, attack.type, attack.progress);
        }
        if (charge) {
            pose.rightArm.x = -1.5;
            pose.leftArm.x = -1.5;
            pose.rightArm.z = 0.45;
            pose.leftArm.z = -0.45;
            pose.torso.x += 0.1;
        } else if (isAtomicAttacking) {
            pose.rightArm.x = -1.1;
            pose.leftArm.x = -1.1;
            pose.rightArm.z = 0.55;
            pose.leftArm.z = -0.55;
            pose.torso.x += 0.1;
        } else if (isRolling) {
            pose.leftArm.x = -0.6;
            pose.rightArm.x = -0.6;
            pose.leftKnee.x = 0.65;
            pose.rightKnee.x = 0.65;
        }
        if ((now - this.hitAt) < 350) {
            applyHitReaction(pose, (now - this.hitAt) / 1000);
        }
        for (const [name, layer] of this.abilityPoses) {
            layer.elapsed += delta;
            if (layer.duration !== null && layer.elapsed >= layer.duration) {
                this.abilityPoses.delete(name);
                continue;
            }
            if (name === 'action' && (attack || charge || isAtomicAttacking || isRolling)) continue;
            const abilityPose = typeof layer.pose === 'function' ? layer.pose(layer.elapsed) : layer.pose;
            this.validatePose(abilityPose);
            for (const [bone, rotation] of Object.entries(abilityPose)) {
                Object.assign(pose[bone], rotation);
            }
        }
        const blend = 1 - Math.exp(-(attack ? 24 : 12) * delta);
        for (const [bone, rotation] of Object.entries(pose)) {
            for (const [axis, value] of Object.entries(rotation)) {
                player.userData[bone].rotation[axis] += (value - player.userData[bone].rotation[axis]) * blend;
            }
        }
    }
};

function playActionGesture(kind) {
    if (!playerAnimation.rest) return;
    const duration = 0.45;
    playerAnimation.setAbilityPose('action', elapsed => {
        const t = Math.min(elapsed / duration, 1);
        const windup = THREE.MathUtils.smoothstep(t, 0, 0.2) * (1 - THREE.MathUtils.smoothstep(t, 0.2, 0.55));
        const release = THREE.MathUtils.smoothstep(t, 0.2, 0.52) * (1 - THREE.MathUtils.smoothstep(t, 0.68, 1));
        const rest = playerAnimation.rest;
        const casting = kind === 'cast';
        const throwing = kind === 'throw';
        return {
            hips: { y: rest.hips.y + windup * 0.1 - release * 0.1 },
            torso: {
                y: rest.torso.y + windup * 0.22 - release * (casting ? 0.12 : 0.25),
                x: rest.torso.x - windup * 0.06 + release * 0.13
            },
            head: { y: rest.head.y - windup * 0.1 + release * 0.1 },
            rightArm: {
                x: rest.rightArm.x + windup * (throwing ? 0.45 : 0.1) - release * (throwing ? 1.55 : 1.15),
                z: rest.rightArm.z + windup * 0.1 - release * 0.12
            },
            rightForearm: { z: rest.rightForearm.z + windup * 0.4 - release * 0.1 },
            leftArm: { x: rest.leftArm.x - release * (casting ? 1.05 : 0.3) },
            leftForearm: { z: rest.leftForearm.z - release * (casting ? 0.2 : 0.08) }
        };
    }, duration);
}

function playDomainGesture(slot, styleName) {
    if (!playerAnimation.rest) return;
    const duration = 1.05;
    playerAnimation.setAbilityPose('action', elapsed => {
        const t = Math.min(elapsed / duration, 1);
        const windup = THREE.MathUtils.smoothstep(t, 0, 0.22) * (1 - THREE.MathUtils.smoothstep(t, 0.25, 0.48));
        const strike = THREE.MathUtils.smoothstep(t, 0.24, 0.4) * (1 - THREE.MathUtils.smoothstep(t, 0.7, 1));
        const rest = playerAnimation.rest;
        const heavy = slot === 4;
        const sweep = slot === 2;
        const rush = slot === 3;
        const twist = (styleName === 'Cloning' || styleName === 'CursedAnimals') ? 1 : -1;
        return {
            hips: { y: rest.hips.y + twist * (windup * 0.2 - strike * 0.3) },
            torso: { x: rest.torso.x - windup * 0.18 + strike * (heavy ? 0.48 : 0.25), y: rest.torso.y + twist * (windup * 0.35 - strike * 0.42) },
            head: { x: rest.head.x + windup * 0.12 - strike * 0.18, y: rest.head.y - twist * windup * 0.18 },
            rightArm: { x: rest.rightArm.x + windup * 0.55 - strike * (heavy ? 2 : 1.6), z: rest.rightArm.z + windup * 0.25 + strike * (sweep ? 0.55 : -0.15) },
            leftArm: { x: rest.leftArm.x + windup * 0.2 - strike * (heavy ? 1.8 : rush ? 0.45 : 1.1), z: rest.leftArm.z - windup * 0.18 - strike * (sweep ? 0.55 : 0.12) },
            rightForearm: { z: rest.rightForearm.z + windup * 0.7 - strike * 0.2 },
            leftForearm: { z: rest.leftForearm.z - windup * 0.35 + strike * 0.15 },
            leftKnee: { x: rest.leftKnee.x + windup * 0.35 + strike * (heavy ? 0.55 : 0.2) },
            rightKnee: { x: rest.rightKnee.x + windup * 0.25 + strike * 0.15 }
        };
    }, duration);
}

// משתני מערכת חיות מקוללות והצל
let activeDogs = [];
let activeBird = null; let birdTimer = 0; let isRidingBird = false;
let activeWhiteMonster = null; let whiteMonsterTimer = 0; let monsterRockTimer = 0; let whiteMonsterHealth = 120;
let monsterRocks = [];

let landedTimer = 0;
let isShadowDash = false;
let shadowDashTimer = 0;
let shadowMesh = null;

// מערכת חרב סגולה של אטומיק
let purpleSword = null; let purpleSwordActive = false; let purpleSwordTimer = 0;

function equipPurpleSword() {
    if (purpleSwordActive) return;
    purpleSwordActive = true; purpleSwordTimer = Date.now() + 30000;
    playActionGesture('throw');
    purpleSword = createWeapon('atomic');
    purpleSword.position.set(0, 0, 0.15);
    if (playerAnimation.rest) setHumanoidSwordGrip(purpleSword);
    else purpleSword.rotation.x = Math.PI / 2;
    player.userData.rightHand.add(purpleSword);
}

function unequipPurpleSword() {
    if (!purpleSwordActive) return;
    purpleSwordActive = false;
    if (purpleSword) { releaseWeapon(purpleSword); purpleSword = null; }
}

let purpleBeams = [];
function spawnPurpleBeam() {
    playActionGesture('throw');
    const beamGeo = new THREE.BoxGeometry(1.5, 0.2, 5);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x9400d3, transparent: true, opacity: 0.6 });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    const angle = player.rotation.y;
    beam.position.copy(player.position);
    beam.position.x += Math.sin(angle) * 2.5; beam.position.z += Math.cos(angle) * 2.5;
    beam.position.y = currentFloorHeight + 0.1; beam.rotation.y = angle;
    beam.userData = { expiry: Date.now() + 4000, lastDamage: 0 };
    scene.add(beam); purpleBeams.push(beam);
}

class PlayerDeathManager {
    constructor() { this.isDead = false; }
    triggerDeath(playerObj, playerHealthUIDiv, showTextFunc) {
        if (this.isDead) return; this.isDead = true;
        endDomain();
        deactivateStyle(activeStyle);
        unequipPurpleSword(); deathOverlay.style.display = 'block'; showTextFunc("YOU DIED", '#ff0000', 60, 4000);
        document.exitPointerLock(); activeStyle = "None";
        refreshStyleHud();
        
        playerBurnTimer = 0; 
        consecutiveDodges = 0;
        shieldActive = false;
        shieldAmount = 0;
        shieldUI.style.display = 'none';
        
        isTriangleMode = false;
        if (activeTriangle) { scene.remove(activeTriangle); activeTriangle = null; }
        isAuraActive = false;
        if (auraMesh) { scene.remove(auraMesh); auraMesh = null; }
        isArrowMode = false;
        ammoDiv.style.display = 'none';
        
        isShadowDash = false;
        if (shadowMesh) shadowMesh.visible = false;
        player.visible = true;
        isRidingBird = false;
        if (activeBird) { scene.remove(activeBird); activeBird = null; }
        
        consecutivePlayerHits = 0; 

        setTimeout(() => {
            playerHealth = 100; playerHealthUIDiv.innerText = "PLAYER HEALTH: 100";
            deathOverlay.style.display = 'none'; this.isDead = false; lastCombatTime = 0;   
            
            // Center spawn to fix falling through the floor
            playerObj.position.set(-15, 4.05, -15); 
            currentFloorHeight = 4.05;
            if (typeof velocityY !== 'undefined') velocityY = 0;

            isPlayerInvulnerable = true;
            invulnerabilityTimer = Date.now() + 5000;
            showTextFunc("SPAWN PROTECTION: 5 SECONDS", '#00ffff', 40, 2000);
        }, 4000);
    }
    canAction() { return !this.isDead; }
}
const deathManager = new PlayerDeathManager();

const notebookGeo = new THREE.BoxGeometry(0.15, 0.4, 0.3);
const notebookMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.8 });
const deathNotebook = new THREE.Mesh(notebookGeo, notebookMat);
deathNotebook.position.set(0, 0, 0.1); deathNotebook.visible = false;
player.userData.rightHand.add(deathNotebook);

const shoutRingGeo = new THREE.RingGeometry(0.1, 1, 32);
const shoutRingMat = new THREE.MeshBasicMaterial({ color: 0x00ffff, side: THREE.DoubleSide, transparent: true, opacity: 0 });
const shoutRing = new THREE.Mesh(shoutRingGeo, shoutRingMat);
shoutRing.rotation.x = Math.PI / 2; shoutRing.visible = false; scene.add(shoutRing);

let npcsList = []; let activeCows = []; 
const maxNPCs = 15;
for (let i = 0; i < maxNPCs; i++) spawnNewNPC();

for (let i = 0; i < 5; i++) spawnBandit();
for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI * 2 / 12;
    spawnNewNPC(Math.cos(angle) * 90, Math.sin(angle) * 90);
}

function spawnNewNPC(x = (Math.random() - 0.5) * 60, z = (Math.random() - 0.5) * 60) {
    let newNpc = createHuman(0xcc2222, 0x553311, false);
    newNpc.position.set(x, 1.05, z);
    scene.add(newNpc);
    let state = {
        mesh: newNpc, isAlive: true, health: 100, changeDirTimer: 0,
        moveDir: new THREE.Vector3((Math.random() - 0.5), 0, (Math.random() - 0.5)).normalize(),
        speed: 0.03 + Math.random() * 0.03, isHavingHeartAttack: false, heartAttackTimer: 0,
        isAggressive: false, punchCooldown: 0, isPunching: false, punchAnimTimer: 0,
        freezeTimer: 0, nerfTimer: 0, isFlyingUp: false, flyTimer: 0, type: 'npc',
        isArrowKnocked: false, knockDir: new THREE.Vector3(), knockStart: new THREE.Vector3()
    };
    npcsList.push(state);
}

function spawnBandit() {
    let banditMesh = createBandit();
    banditMesh.position.set((Math.random() - 0.5) * 60, 1.05, (Math.random() - 0.5) * 60);
    scene.add(banditMesh);
    let state = {
        mesh: banditMesh, isAlive: true, health: 100, changeDirTimer: 0,
        moveDir: new THREE.Vector3((Math.random() - 0.5), 0, (Math.random() - 0.5)).normalize(),
        speed: 0.04 + Math.random() * 0.02, isHavingHeartAttack: false, heartAttackTimer: 0,
        isAggressive: false, punchCooldown: 0, isPunching: false, punchAnimTimer: 0,
        freezeTimer: 0, nerfTimer: 0, isFlyingUp: false, flyTimer: 0, type: 'bandit',
        attackCount: 0, hitsOnPlayer: 0,
        isArrowKnocked: false, knockDir: new THREE.Vector3(), knockStart: new THREE.Vector3()
    };
    npcsList.push(state);
}

let npcAvatarTemplate = null;
function loadNpcAvatarTemplate() {
    if (typeof THREE.GLTFLoader !== 'function' || !THREE.SkeletonUtils) {
        const message = 'Could not load enemy avatar: required 3D loaders are unavailable.';
        console.error(message);
        showTemporaryText(message, '#ffaaaa', 30, 8000);
        return;
    }
    new THREE.GLTFLoader().load('assets/npc.vrm', (gltf) => {
        const avatar = gltf.scene;
        const missing = Object.values(humanoidBoneNames).filter(name => !avatar.getObjectByName(name));
        avatar.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(avatar);
        const size = bounds.getSize(new THREE.Vector3());
        if (missing.length || !Number.isFinite(size.y) || size.y <= 0) {
            const message = `Could not load enemy avatar: ${missing.length ? 'missing bones ' + missing.join(', ') : 'invalid dimensions'}.`;
            console.error(message);
            showTemporaryText(message, '#ffaaaa', 30, 8000);
            return;
        }
        const scale = 2.5 / size.y;
        const center = bounds.getCenter(new THREE.Vector3());
        avatar.scale.setScalar(scale);
        avatar.position.set(-center.x * scale, -0.8 - bounds.min.y * scale, -center.z * scale);
        npcAvatarTemplate = avatar;
    }, undefined, (error) => {
        const message = 'Could not load enemy avatar. Check assets/npc.vrm and the local server.';
        console.error(message, error);
        showTemporaryText(message, '#ffaaaa', 30, 8000);
    });
}

function attachNpcAvatar(npc) {
    const avatar = THREE.SkeletonUtils.clone(npcAvatarTemplate);
    const bones = {};
    for (const [key, name] of Object.entries(humanoidBoneNames)) {
        bones[key] = avatar.getObjectByName(name);
    }
    bones.torso.rotation.set(0, 0, 0);
    bones.leftArm.rotation.set(0, 0, -1.05);
    bones.rightArm.rotation.set(0, 0, 1.05);
    bones.leftForearm.rotation.set(0, 0, -0.18);
    bones.rightForearm.rotation.set(0, 0, 0.18);
    bones.leftLeg.rotation.set(0, 0, 0);
    bones.rightLeg.rotation.set(0, 0, 0);
    const rest = {};
    for (const key of playerRigKeys) {
        const rotation = bones[key].rotation;
        rest[key] = { x: rotation.x, y: rotation.y, z: rotation.z };
    }
    const materials = new Map();
    avatar.traverse((object) => {
        if (!object.isMesh || !object.material) return;
        const cloneMaterial = (material) => {
            if (!materials.has(material)) {
                const copy = material.clone();
                materials.set(material, { material: copy, color: copy.color ? copy.color.clone() : null });
            }
            return materials.get(material).material;
        };
        object.material = Array.isArray(object.material)
            ? object.material.map(cloneMaterial)
            : cloneMaterial(object.material);
    });
    const old = npc.mesh.userData;
    if (npc.type === 'bandit') {
        [...old.rightArm.children].forEach((attachment) => {
            bones.rightHand.add(attachment);
            attachment.position.set(0, 0, 0.12);
            if (attachment.userData.weaponKey === 'ice') setHumanoidSwordGrip(attachment);
        });
    } else {
        const sword = createWeapon('ice');
        sword.position.set(0, 0, 0.12);
        setHumanoidSwordGrip(sword);
        bones.rightHand.add(sword);
    }
    ['torso', 'head', 'leftLeg', 'rightLeg', 'leftArm', 'rightArm'].forEach(key => { old[key].visible = false; });
    npc.mesh.add(avatar);
    npc.avatar = {
        bones, rest, materials: Array.from(materials.values()), blinkTargets: collectBlinkTargets(avatar),
        lastPosition: npc.mesh.position.clone(), lastTime: performance.now(),
        elapsed: 0, phase: Math.random() * Math.PI * 2, blinkOffset: Math.random() * 4.7, movement: 0
    };
    old.avatarTintMaterials = npc.avatar.materials;
    setHumanColor(npc.mesh, old.torso.material.color.getHex());
}

function updateNpcAvatar(npc, now, worldScale = 1) {
    if (!npc.avatar && npcAvatarTemplate && (npc.type === 'bandit' || npc.isAggressive)) attachNpcAvatar(npc);
    if (!npc.avatar) return;
    const state = npc.avatar;
    const delta = Math.min((now - state.lastTime) / 1000, 0.05) * worldScale;
    state.lastTime = now;
    if (isChronoFrozen(npc, now)) return;
    state.elapsed += delta;
    const dx = npc.mesh.position.x - state.lastPosition.x;
    const dz = npc.mesh.position.z - state.lastPosition.z;
    const distance = Math.hypot(dx, dz);
    state.lastPosition.copy(npc.mesh.position);
    const targetMovement = npc.isArrowKnocked ? 0 : Math.min(distance / 0.06, 1);
    state.movement += (targetMovement - state.movement) * (1 - Math.exp(-7 * delta));
    state.phase += distance * 6;
    const stride = Math.sin(state.phase) * state.movement;
    const sway = Math.sin(state.elapsed * 0.9 + state.blinkOffset);
    const breath = Math.sin(state.elapsed * 1.8 + state.blinkOffset);
    const pose = {};
    for (const key of playerRigKeys) pose[key] = { ...state.rest[key] };
    pose.hips.z += stride * 0.035 + sway * 0.012;
    pose.torso.x += breath * 0.025 + state.movement * 0.05;
    pose.torso.y -= stride * 0.08;
    pose.torso.z -= stride * 0.025 + sway * 0.015;
    pose.head.x -= breath * 0.015;
    pose.head.z += sway * 0.018;
    pose.leftLeg.x += stride * 0.55;
    pose.rightLeg.x -= stride * 0.55;
    pose.leftKnee.x += Math.max(0, -stride) * 0.5;
    pose.rightKnee.x += Math.max(0, stride) * 0.5;
    pose.leftArm.x -= stride * 0.4 - sway * 0.04;
    pose.rightArm.x += stride * 0.4 - sway * 0.04;
    pose.leftArm.z += breath * 0.04;
    pose.rightArm.z -= breath * 0.04;
    if (npc.isPunching) applyCombatPose(pose, true, npc.attackVariant || 0, npc.punchAnimTimer);
    if (chronoThrow && chronoThrow.npc === npc) {
        pose.torso.x = -0.5;
        pose.leftArm.x = -0.8;
        pose.rightArm.x = -0.8;
        pose.leftLeg.x = 0.3;
        pose.rightLeg.x = -0.3;
    }
    if (npc.hitAt !== undefined && now - npc.hitAt < 350) {
        applyHitReaction(pose, (now - npc.hitAt) / 1000);
    }
    if (npc.isHavingHeartAttack) {
        pose.leftArm.x = npc.mesh.userData.leftArm.rotation.x;
        pose.leftArm.z = npc.mesh.userData.leftArm.rotation.z;
    }
    const blend = 1 - Math.exp(-(npc.isPunching ? 24 : 12) * delta);
    for (const [key, rotation] of Object.entries(pose)) {
        for (const axis of ['x', 'y', 'z']) {
            state.bones[key].rotation[axis] += (rotation[axis] - state.bones[key].rotation[axis]) * blend;
        }
    }
    updateBlinkTargets(state.blinkTargets, state.elapsed, state.blinkOffset);
}

function turnNpcToward(npc, angle, worldScale) {
    if (worldScale === 1) {
        npc.mesh.rotation.y = angle;
    } else {
        const difference = angle - npc.mesh.rotation.y;
        npc.mesh.rotation.y += Math.atan2(Math.sin(difference), Math.cos(difference)) * worldScale;
    }
}

// ==========================================
// 4. מכניקות קוביה, קולדאונים, שחקן, צורות הרסניות
// ==========================================
let clones = []; let cloneTimer = null; let isPunching = false; let punchTimer = 0;
let isAtomicAttacking = false; let atomicAttackTimer = null; let atomicLaserRing = null; let atomicDome = null; let laserRadius = 0.1; let isLaserExpanding = false;   
let isWritingDeathNote = false; let deathNoteTimer = 0; let deathNoteCooldown = false; let currentDeathNoteTarget = null; 

let cloningAmmo = 30; 
let cloningSwordsEquipped = false;
let isReloadingSwords = false;
let thrownSwords = [];
let energyBalls = [];

let isAuraActive = false;
let auraTimer = 0;
let auraDamageTick = 0;
let auraMesh = null;

let isTriangleMode = false;
let activeTriangle = null;
let triangleScale = 1.0;
let flyingTriangles = [];

let isArrowMode = false;
let arrowAmmo = 3;
let activeArrows = [];
let isReloadingArrows = false;

let isSharinganActive = false;
let sharinganTimer = 0;
let activeCrowsSet = [];
let hoveringCrows = []; 

let cooldownTimers = {
    Explosion: { 1: 0, 2: 0, 3: 0, 4: 0 },
    Atomic: { 1: 0, 2: 0, 3: 0, 4: 0 },
    Cloning: { 1: 0, 2: 0, 3: 0, 4: 0 }, 
    DestructiveShapes: { 1: 0, 2: 0, 3: 0, 4: 0 },
    CursedAnimals: { 1: 0, 2: 0, 3: 0, 4: 0 },
    Chrono: { 1: 0, 2: 0, 3: 0, 4: 0 }
};

let cooldownMaxes = {
    Explosion: { 1: 10000, 2: 5000, 3: 20000, 4: 15000 },
    Atomic: { 1: 30000, 2: 35000, 3: 2000, 4: 40000 }, 
    Cloning: { 1: 12000, 2: 2500, 3: 6000, 4: 25000 },  
    DestructiveShapes: { 1: 10000, 2: 20000, 3: 5000, 4: 3000 }, 
    CursedAnimals: { 1: 8000, 2: 12000, 3: 20000, 4: 30000 },
    Chrono: { 1: 6000, 2: 12000, 3: 10000, 4: 45000 }
};

function startCooldown(style, slot) {
    if (!cooldownMaxes[style] || !cooldownMaxes[style][slot]) return;
    cooldownTimers[style][slot] = Date.now() + cooldownMaxes[style][slot];
    if (style === activeStyle) gainDomainCharge(4);
}

function isOnCooldown(style, slot) {
    if (!cooldownTimers[style] || !cooldownTimers[style][slot]) return false;
    return Date.now() < cooldownTimers[style][slot];
}

let is1Pressed = false; let cubeGrowthDirection = 1; let isZAttacking = false; let isZCharging = false;
let purpleCube = null; let cubeScale = 0.5; let zStage = "none"; let targetHeight = 6;
let isRolling = false; let rollTimer = 0; let rollDirection = new THREE.Vector3();
let chronoAim = null; let chronoDash = null; let chronoThrow = null;
let chronoSlowUntil = 0;
let chronoLastFrame = performance.now();
let chronoWorldTime = Date.now() * 0.01;

function removeAbilityObject(object) {
    if (!object) return;
    if (object.parent) object.parent.remove(object);
    const geometries = new Set();
    const materials = new Set();
    object.traverse(part => {
        if (part.geometry) geometries.add(part.geometry);
        if (part.material) {
            (Array.isArray(part.material) ? part.material : [part.material]).forEach(material => materials.add(material));
        }
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
}

function clearAbilityObjects(objects) {
    objects.forEach(removeAbilityObject);
    objects.length = 0;
}

function chronoDirection() {
    return new THREE.Vector3(Math.sin(cameraYaw), 0, Math.cos(cameraYaw));
}

function chronoSafeDistance(start, direction, distance) {
    let safe = 0;
    const position = start.clone();
    while (safe < distance) {
        const next = Math.min(distance, safe + 0.2);
        position.copy(start).addScaledVector(direction, next);
        if (Math.abs(position.x) > worldEdge - 0.45 || Math.abs(position.z) > worldEdge - 0.45 || collidesWithWorld(position)) break;
        safe = next;
    }
    return safe;
}

function thawChronoNpc(npc) {
    if (!npc.chronoFreeze) return;
    npc.chronoFreeze = null;
    if (npc.isAlive && npc.freezeTimer <= 0) setHumanColor(npc.mesh, npc.mesh.userData.shirtColor);
}

function isChronoFrozen(npc, now = performance.now()) {
    if (!npc.chronoFreeze) return false;
    if (!npc.chronoFreeze.untilHit && now >= npc.chronoFreeze.until) {
        thawChronoNpc(npc);
        return false;
    }
    return true;
}

function freezeChronoNpc(npc, untilHit) {
    if (!npc.isAlive) return;
    if (chronoThrow && chronoThrow.npc === npc) {
        npc.mesh.position.y = chronoThrow.baseY;
        chronoThrow = null;
    }
    if (!npc.chronoFreeze || untilHit || !npc.chronoFreeze.untilHit) {
        npc.chronoFreeze = { untilHit, until: untilHit ? 0 : performance.now() + 5000 };
    }
    npc.isPunching = false;
    npc.mesh.userData.rightArm.rotation.x = 0;
    setHumanColor(npc.mesh, 0x80d9ed);
}

function freezeChronoPath(start, end, excludedNpc = null) {
    const dx = end.x - start.x, dz = end.z - start.z;
    const lengthSq = dx * dx + dz * dz;
    npcsList.forEach(npc => {
        if (!npc.isAlive || npc === excludedNpc || Math.abs(npc.mesh.position.y - start.y) > 2.8) return;
        const pos = npc.mesh.position;
        const t = lengthSq ? THREE.MathUtils.clamp(((pos.x - start.x) * dx + (pos.z - start.z) * dz) / lengthSq, 0, 1) : 0;
        const closest = new THREE.Vector3(start.x + dx * t, start.y, start.z + dz * t);
        if (Math.hypot(pos.x - closest.x, pos.z - closest.z) <= 1.15 &&
            !firstProjectileHit(closest, pos, [], 0)) freezeChronoNpc(npc, false);
    });
}

function cancelChronoAim() {
    if (chronoAim) removeAbilityObject(chronoAim.group);
    chronoAim = null;
    chronoChargeUI.style.display = 'none';
}

function beginChronoAim() {
    if (chronoAim) { cancelChronoAim(); return; }
    if (chronoDash || !isGrounded || isRolling || isShadowDash) {
        showTemporaryText('Land before using Time Dash', '#83e9ff', 20, 1200);
        return;
    }
    const group = new THREE.Group();
    const line = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ color: 0x83e9ff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })
    );
    const marker = new THREE.Mesh(
        new THREE.RingGeometry(0.35, 0.48, 32),
        new THREE.MeshBasicMaterial({ color: 0x83e9ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })
    );
    marker.rotation.x = -Math.PI / 2;
    group.add(line, marker); scene.add(group);
    chronoAim = { group, line, marker, charging: false, started: 0, distance: 0 };
    chronoChargeUI.style.display = 'block';
    updateChronoAim(performance.now());
}

function updateChronoAim(now) {
    if (!chronoAim) return;
    if (chronoAim.charging) chronoAim.distance = Math.min(20, (now - chronoAim.started) / 100);
    const direction = chronoDirection();
    const distance = chronoSafeDistance(player.position, direction, chronoAim.distance);
    const start = player.position.clone(); start.y += playerFeetOffset + 0.08;
    const end = start.clone().addScaledVector(direction, distance);
    chronoAim.line.position.copy(start).addScaledVector(direction, distance / 2);
    chronoAim.line.rotation.set(-Math.PI / 2, 0, Math.PI + cameraYaw);
    chronoAim.line.scale.set(0.16, distance, 1);
    chronoAim.marker.position.copy(end);
    chronoChargeUI.querySelector('.chrono-charge-label').textContent = chronoAim.charging
        ? `Dash: ${chronoAim.distance.toFixed(1)} / 20${distance + 0.1 < chronoAim.distance ? ' (blocked)' : chronoAim.distance >= 20 ? ' - release' : ''}`
        : 'Hold left mouse to charge (Esc to cancel)';
    chronoChargeUI.querySelector('.chrono-charge-fill').style.width = (chronoAim.distance / 20 * 100) + '%';
}

function launchChronoDash() {
    if (!chronoAim || !chronoAim.charging) return;
    updateChronoAim(performance.now());
    const direction = chronoDirection();
    const distance = chronoSafeDistance(player.position, direction, chronoAim.distance);
    cancelChronoAim();
    if (distance < 0.1) {
        showTemporaryText('No room to dash', '#83e9ff', 20, 1200);
        return;
    }
    chronoDash = { direction, remaining: distance };
    lastCombatTime = Date.now();
    startCooldown('Chrono', 1);
    if (playerAnimation.rest) {
        const rest = playerAnimation.rest;
        playerAnimation.setAbilityPose('chronoDash', {
            torso: { x: rest.torso.x + 0.35 },
            rightArm: { x: rest.rightArm.x + 0.5 },
            leftArm: { x: rest.leftArm.x + 0.5 }
        });
    }
}

function finishChronoDash() {
    chronoDash = null;
    playerAnimation.clearAbilityPose('chronoDash');
}

function performChronoSlam() {
    if (!isGrounded) {
        showTemporaryText('Land before using Freeze Slam', '#83e9ff', 20, 1200);
        return;
    }
    lastCombatTime = Date.now();
    npcsList.forEach(npc => {
        if (npc.isAlive && Math.abs(npc.mesh.position.y - player.position.y) <= 2.5 &&
            Math.hypot(npc.mesh.position.x - player.position.x, npc.mesh.position.z - player.position.z) <= 5) {
            freezeChronoNpc(npc, true);
        }
    });
    if (playerAnimation.rest) {
        const rest = playerAnimation.rest;
        playerAnimation.setAbilityPose('chronoSlam', elapsed => {
            const amount = Math.sin(Math.PI * Math.min(elapsed / 0.5, 1));
            return {
                torso: { x: rest.torso.x + amount * 0.5 },
                rightArm: { x: rest.rightArm.x - amount * 1.5 },
                leftArm: { x: rest.leftArm.x - amount * 0.7 },
                rightKnee: { x: rest.rightKnee.x + amount * 0.4 }
            };
        }, 0.5);
    }
    const effect = new THREE.Mesh(
        new THREE.RingGeometry(1.0, 1.18, 48),
        new THREE.MeshBasicMaterial({ color: 0x83e9ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })
    );
    effect.rotation.x = -Math.PI / 2;
    effect.position.copy(player.position); effect.position.y += playerFeetOffset + 0.08;
    effect.scale.setScalar(5 / 1.18);
    effect.userData.expires = Date.now() + 220;
    scene.add(effect); attackEffects.push(effect);
    startCooldown('Chrono', 2);
}

function beginChronoThrow() {
    if (chronoThrow) return false;
    let target = null, nearest = 3;
    npcsList.forEach(npc => {
        const distance = player.position.distanceTo(npc.mesh.position);
        if (npc.isAlive && !npc.isHavingHeartAttack && !isChronoFrozen(npc) && distance < nearest && isMeleeHit(player, npc.mesh, 3)) {
            target = npc; nearest = distance;
        }
    });
    if (!target) {
        showTemporaryText('No nearby target in front', '#83e9ff', 20, 1200);
        return false;
    }
    target.isPunching = false; target.isArrowKnocked = false;
    chronoThrow = { npc: target, direction: chronoDirection(), distance: 0, baseY: target.mesh.position.y };
    lastCombatTime = Date.now();
    playActionGesture('throw');
    startCooldown('Chrono', 3);
    return true;
}

function startChronoSlow() {
    chronoSlowUntil = performance.now() + 15000;
    lastCombatTime = Date.now();
    chronoOverlay.style.display = 'block';
    playActionGesture('cast');
    startCooldown('Chrono', 4);
}

function updateChronoSlow(now) {
    if (chronoSlowUntil && now >= chronoSlowUntil) {
        chronoSlowUntil = 0;
        chronoOverlay.style.display = 'none';
    }
    return chronoSlowUntil ? 0.1 : 1;
}

function updateChronoMotion(delta, worldScale) {
    if (chronoDash) {
        const dash = chronoDash;
        const start = player.position.clone();
        const intended = Math.min(dash.remaining, 40 * delta);
        const distance = chronoSafeDistance(start, dash.direction, intended);
        player.position.addScaledVector(dash.direction, distance);
        freezeChronoPath(start, player.position);
        dash.remaining -= distance;
        if (distance + 0.0001 < intended || dash.remaining <= 0.0001) finishChronoDash();
    }
    if (chronoThrow) {
        const thrown = chronoThrow;
        if (!thrown.npc.isAlive) { chronoThrow = null; return; }
        const start = thrown.npc.mesh.position.clone(); start.y = thrown.baseY;
        const intended = Math.min(20 - thrown.distance, 30 * delta * worldScale);
        const distance = chronoSafeDistance(start, thrown.direction, intended);
        const end = start.clone().addScaledVector(thrown.direction, distance);
        freezeChronoPath(start, end, thrown.npc);
        thrown.distance += distance;
        thrown.npc.mesh.position.copy(end);
        thrown.npc.mesh.position.y += Math.sin(Math.PI * thrown.distance / 20) * 1.5;
        if (distance + 0.0001 < intended || thrown.distance >= 20 - 0.0001) {
            thrown.npc.mesh.position.y = thrown.baseY;
            freezeChronoNpc(thrown.npc, false);
            chronoThrow = null;
        }
    }
}

function endAtomicAttack() {
    clearTimeout(atomicAttackTimer);
    atomicAttackTimer = null;
    if (!isAtomicAttacking) return;
    removeAbilityObject(atomicLaserRing); atomicLaserRing = null;
    removeAbilityObject(atomicDome); atomicDome = null;
    isLaserExpanding = false; isAtomicAttacking = false;
    scene.background = new THREE.Color(originalBgColor);
    light.color.setHex(0xffffff); light.intensity = 1.2;
    ambientLight.color.setHex(0x555555); ambientLight.intensity = 1.0;
}

function deactivateStyle(styleName) {
    playerAnimation.clearAbilityPose('action');
    isPunching = false;
    if (styleName === 'Atomic') {
        unequipPurpleSword();
        endAtomicAttack();
        clearAbilityObjects(purpleBeams);
        clearAbilityObjects(activePurpleCircles.map(circle => circle.mesh));
        activePurpleCircles.length = 0;
        clearAbilityObjects(attackEffects);
    } else if (styleName === 'Cloning') {
        cloningSwordsEquipped = false;
        isSharinganActive = false;
        sharinganOverlay.style.display = 'none';
        clearTimeout(cloneTimer); cloneTimer = null;
        clearAbilityObjects(clones);
        clearAbilityObjects(hoveringCrows);
        clearAbilityObjects(activeCrowsSet);
        thrownSwords.forEach(releaseWeapon); thrownSwords.length = 0;
        clearAbilityObjects(energyBalls);
    } else if (styleName === 'DestructiveShapes') {
        isArrowMode = false;
        isTriangleMode = false;
        isAuraActive = false;
        is1Pressed = false; isZAttacking = false; isZCharging = false; zStage = 'none';
        removeAbilityObject(activeTriangle); activeTriangle = null;
        removeAbilityObject(auraMesh); auraMesh = null;
        removeAbilityObject(purpleCube); purpleCube = null;
        clearAbilityObjects(flyingTriangles);
        clearAbilityObjects(activeArrows);
        npcsList.forEach(npc => { npc.isArrowKnocked = false; });
    } else if (styleName === 'CursedAnimals') {
        clearAbilityObjects(activeCows.map(cow => cow.mesh)); activeCows.length = 0;
        clearAbilityObjects(activeDogs.map(dog => dog.mesh)); activeDogs.length = 0;
        clearAbilityObjects(monsterRocks.map(rock => rock.mesh)); monsterRocks.length = 0;
        removeAbilityObject(activeBird); activeBird = null; isRidingBird = false;
        removeAbilityObject(activeWhiteMonster); activeWhiteMonster = null;
    } else if (styleName === 'Explosion') {
        shoutRing.visible = false;
        npcsList.forEach(npc => {
            if (npc.freezeTimer > 0) {
                npc.freezeTimer = 0;
                setHumanColor(npc.mesh, npc.mesh.userData.shirtColor);
            }
            npc.nerfTimer = 0;
            if (npc.dragonCrackActive) {
                npc.isFlyingUp = false;
                npc.dragonCrackActive = false;
                npc.mesh.position.y = 1.05;
            }
        });
    } else if (styleName === 'Chrono') {
        cancelChronoAim();
        finishChronoDash();
        playerAnimation.clearAbilityPose('chronoSlam');
        if (chronoThrow && chronoThrow.npc.isAlive) chronoThrow.npc.mesh.position.y = chronoThrow.baseY;
        chronoThrow = null;
        chronoSlowUntil = 0;
        chronoOverlay.style.display = 'none';
        npcsList.forEach(thawChronoNpc);
        clearAbilityObjects(attackEffects);
    }
    const activationMessage = {
        Atomic: 'I am... ATOMIC',
        Cloning: 'SHARINGAN ACTIVE!',
        DestructiveShapes: 'DAMAGE AURA ON!'
    }[styleName];
    if (activationMessage && milkText.innerText === activationMessage) {
        clearTimeout(temporaryTextTimer);
        milkText.style.display = 'none';
    }
    ammoDiv.style.display = 'none';
}

const domainDefinitions = {
    Atomic: {
        name: 'Atomic: Violet Singularity', color: '#c58aff', sky: 0x160b30, form: 'crystal',
        abilities: [
            { name: 'Void Impalement', hint: 'Two void lances strike the nearest enemy for 45 damage each.', type: 'target', damage: 45, waves: 2, range: 18, cooldown: 4000, form: 'spear' },
            { name: 'Gravity Collapse', hint: 'Two gravity pulses pull nearby enemies inward and deal 30 damage each.', type: 'area', damage: 30, waves: 2, radius: 7, push: -3, cooldown: 6500, form: 'orb' },
            { name: 'Rift Execution', hint: 'Blink forward and unleash two 35-damage rift blasts.', type: 'blink', damage: 35, waves: 2, radius: 4, distance: 10, cooldown: 7000, form: 'crystal' },
            { name: 'Event Horizon', hint: 'Two 55-damage blasts pull enemies into a four-second damaging rift.', type: 'targetArea', damage: 55, waves: 2, radius: 6, range: 18, push: -2, field: 15, cooldown: 13000, form: 'orb' }
        ]
    },
    Explosion: {
        name: 'Explosion: Inferno Citadel', color: '#ff9869', sky: 0x30100c, form: 'flame',
        abilities: [
            { name: 'Detonation Chain', hint: 'Three explosions strike the nearest enemy for 30 damage each.', type: 'target', damage: 30, waves: 3, range: 18, cooldown: 4000, form: 'orb' },
            { name: 'Cataclysm Wave', hint: 'Two fiery shockwaves deal 35 damage each and throw enemies back.', type: 'area', damage: 35, waves: 2, radius: 8, push: 3, cooldown: 6500, form: 'flame' },
            { name: 'Volcanic Grave', hint: 'Two eruptions deal 35 damage each and leave burning ground for four seconds.', type: 'targetArea', damage: 35, waves: 2, radius: 5, range: 18, field: 15, cooldown: 8500, form: 'flame' },
            { name: 'Dragon Apocalypse', hint: 'Three massive eruptions around you deal 45 damage each.', type: 'area', damage: 45, waves: 3, radius: 11, cooldown: 13000, form: 'flame' }
        ]
    },
    Cloning: {
        name: 'Cloning: Mirror Labyrinth', color: '#75d9f4', sky: 0x092331, form: 'mirror',
        abilities: [
            { name: 'Mirror Execution', hint: 'Three mirror clones strike the nearest enemy for 30 damage each.', type: 'target', damage: 30, waves: 3, range: 18, cooldown: 4000, form: 'clone' },
            { name: 'Kunai Tempest', hint: 'Three volleys hit the nearest enemy for 35 damage each.', type: 'target', damage: 35, waves: 3, range: 18, cooldown: 6500, form: 'spear' },
            { name: 'Mirror Reversal', hint: 'Clones strike around an enemy twice for 35 damage and restore 20 health.', type: 'targetArea', damage: 35, waves: 2, radius: 5, range: 18, healing: 20, cooldown: 9000, form: 'clone' },
            { name: 'Legion Ambush', hint: 'A clone legion strikes nearby enemies three times for 40 damage each.', type: 'area', damage: 40, waves: 3, radius: 10, cooldown: 13000, form: 'clone' }
        ]
    },
    DestructiveShapes: {
        name: 'Destructive Shapes: Prism Nexus', color: '#f37db7', sky: 0x290d2d, form: 'prism',
        abilities: [
            { name: 'Cube Crusher', hint: 'Two crushing cubes hit the nearest enemy for 45 damage each.', type: 'target', damage: 45, waves: 2, range: 18, cooldown: 4000, form: 'cube' },
            { name: 'Prism Shatter', hint: 'Two prism blasts deal 30 damage each and push nearby enemies.', type: 'area', damage: 30, waves: 2, radius: 8, push: 3, cooldown: 6500, form: 'prism' },
            { name: 'Triangle Prison', hint: 'Two strikes deal 30 damage each and create a four-second prism field.', type: 'targetArea', damage: 30, waves: 2, radius: 5, range: 18, field: 15, cooldown: 8500, form: 'prism' },
            { name: 'Fractal Annihilation', hint: 'Three geometric detonations deal 45 damage each to nearby enemies.', type: 'area', damage: 45, waves: 3, radius: 10, cooldown: 13000, form: 'cube' }
        ]
    },
    CursedAnimals: {
        name: 'Cursed Animals: Beast Sanctuary', color: '#ddc27c', sky: 0x1d2411, form: 'stone',
        abilities: [
            { name: 'Dire Wolf Hunt', hint: 'Spectral wolves tear into the nearest enemy three times for 30 damage each.', type: 'target', damage: 30, waves: 3, range: 18, cooldown: 4000, form: 'dog' },
            { name: 'Cursed Stampede', hint: 'Two charges deal 35 damage each and push enemies away.', type: 'area', damage: 35, waves: 2, radius: 8, push: 3, cooldown: 6500, form: 'cow' },
            { name: 'Raven Devastation', hint: 'Two aerial dives deal 45 damage each around an enemy.', type: 'targetArea', damage: 45, waves: 2, radius: 5, range: 18, cooldown: 8500, form: 'bird' },
            { name: 'Beast Cataclysm', hint: 'A colossal beast stomps nearby enemies three times for 45 damage each.', type: 'area', damage: 45, waves: 3, radius: 10, cooldown: 13000, form: 'monster' }
        ]
    },
    Chrono: {
        name: 'Chrono: Still Eternity', color: '#83e9ff', sky: 0x0b2637, form: 'clock',
        abilities: [
            { name: 'Paradox Lock', hint: 'Strike the nearest enemy twice for 30 damage and freeze them for five seconds.', type: 'target', damage: 30, waves: 2, freeze: true, range: 18, cooldown: 4500, form: 'clock' },
            { name: 'Absolute Stillness', hint: 'Two time pulses deal 20 damage and freeze nearby enemies for five seconds.', type: 'area', damage: 20, waves: 2, freeze: true, radius: 8, cooldown: 7000, form: 'clock' },
            { name: 'Chrono Execution', hint: 'Rush forward, damaging and freezing enemies in your path for five seconds.', type: 'blink', damage: 35, freezePath: true, radius: 0, distance: 12, cooldown: 7000, form: 'clock' },
            { name: 'End of Time', hint: 'Three temporal ruptures deal 35 damage and freeze nearby enemies for five seconds.', type: 'area', damage: 35, waves: 3, freeze: true, radius: 10, cooldown: 13000, form: 'clock' }
        ]
    }
};

const domainRadius = 20;
let domainCharge = 0;
let domain = null;
let lastDomainToggleCharge = -Infinity;

function gainDomainCharge(amount) {
    if (domain || activeStyle === 'None' || !deathManager.canAction() || amount <= 0) return;
    domainCharge = Math.min(100, domainCharge + amount);
}

function gainDomainToggleCharge() {
    const now = performance.now();
    if (now - lastDomainToggleCharge < 1500) return;
    lastDomainToggleCharge = now;
    gainDomainCharge(4);
}

function refreshDomainHud() {
    const remaining = domain ? Math.max(0, domain.endsAt - performance.now()) : 0;
    const percent = domain ? remaining / 300 : domainCharge;
    const label = domain ? `DOMAIN | ${Math.ceil(remaining / 1000)}s`
        : domainCharge >= 100 ? 'DOMAIN READY | G' : `DOMAIN ${Math.floor(domainCharge)}% | G`;
    const color = domain ? domainDefinitions[domain.style].color : styleInfo[activeStyle].color;
    domainHud.querySelector('.domain-label').textContent = label;
    domainHud.querySelector('.domain-fill').style.width = percent + '%';
    domainHud.querySelector('.domain-fill').style.background = color;
    domainHud.dataset.ready = String(!domain && domainCharge >= 100);
}

function domainContains(position) {
    return !!domain && Math.hypot(position.x - domain.center.x, position.z - domain.center.z) <= domainRadius;
}

function createDomainArena(definition, center) {
    const group = new THREE.Group();
    group.position.copy(center);
    const accent = new THREE.Color(definition.color);
    const shell = new THREE.Mesh(
        new THREE.SphereGeometry(domainRadius, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: definition.sky, side: THREE.BackSide, transparent: true, opacity: 0.88, depthWrite: false })
    );
    group.add(shell);
    const floor = new THREE.Mesh(
        new THREE.CircleGeometry(domainRadius, 64),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(definition.sky).lerp(accent, 0.22), side: THREE.DoubleSide })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.04;
    group.add(floor);
    const rings = [7, 13, 19.5];
    rings.forEach(radius => {
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(radius - 0.07, radius, 64),
            new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide, transparent: true, opacity: 0.7, depthWrite: false })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.07;
        group.add(ring);
    });
    const decorations = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.6, wireframe: definition.form !== 'mirror', depthWrite: false });
    for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI * 2 / 12;
        let geometry;
        if (definition.form === 'clock') geometry = new THREE.TorusGeometry(1.3, 0.09, 8, 24);
        else if (definition.form === 'prism') geometry = new THREE.OctahedronGeometry(1.6);
        else if (definition.form === 'flame') geometry = new THREE.ConeGeometry(1.2, 5, 5);
        else if (definition.form === 'stone') geometry = new THREE.DodecahedronGeometry(1.5, 0);
        else if (definition.form === 'mirror') geometry = new THREE.BoxGeometry(1.2, 4, 0.12);
        else geometry = new THREE.ConeGeometry(1.2, 5, 4);
        const piece = new THREE.Mesh(geometry, material);
        piece.position.set(Math.sin(angle) * 18, 3.2, Math.cos(angle) * 18);
        piece.rotation.y = angle;
        if (definition.form === 'clock') piece.rotation.y = angle + Math.PI / 2;
        decorations.add(piece);
    }
    group.add(decorations);
    scene.add(group);
    return { group, decorations };
}

function startDomain() {
    if (domain) {
        showTemporaryText('Domain already active', '#ffffff', 20, 1200);
        return;
    }
    if (activeStyle === 'None') {
        showTemporaryText('Choose a style first', '#ffffff', 20, 1200);
        return;
    }
    if (domainCharge < 100) {
        showTemporaryText('Use your style and land hits to charge the domain', '#ffffff', 20, 1500);
        return;
    }
    if (!isGrounded || isWritingDeathNote || isShadowDash || isRolling || isRidingBird) {
        showTemporaryText('Land and finish your current action first', '#ffffff', 20, 1200);
        return;
    }
    deactivateStyle(activeStyle);
    const definition = domainDefinitions[activeStyle];
    const center = player.position.clone();
    center.y = mainFloor.position.y + 0.25;
    const arena = createDomainArena(definition, center);
    const vegetation = scene.children.filter(object => object.userData.domainVegetation)
        .map(object => ({ object, visible: object.visible }));
    vegetation.forEach(entry => { entry.object.visible = false; });
    domain = {
        style: activeStyle, center, arena, endsAt: performance.now() + 30000,
        cooldowns: [0, 0, 0, 0], effects: [], fields: [], queued: [], frozen: new Set(), lastUpdate: performance.now(),
        vegetation,
        background: scene.background, fogColor: scene.fog.color.clone(),
        fogNear: scene.fog.near, fogFar: scene.fog.far
    };
    domainCharge = 0;
    scene.background = new THREE.Color(definition.sky);
    scene.fog.color.setHex(definition.sky);
    scene.fog.near = 18;
    scene.fog.far = 65;
    domainOverlay.style.display = 'block';
    domainOverlay.style.boxShadow = `inset 0 0 130px ${definition.color}55`;
    playActionGesture('cast');
    showTemporaryText(definition.name, definition.color, 22, 2000);
    refreshStyleHud();
}

function endDomain() {
    if (!domain) return;
    const ending = domain;
    domain = null;
    ending.frozen.forEach(thawChronoNpc);
    ending.effects.forEach(effect => removeAbilityObject(effect.object));
    removeAbilityObject(ending.arena.group);
    ending.vegetation.forEach(entry => { entry.object.visible = entry.visible; });
    playerAnimation.clearAbilityPose('action');
    scene.background = ending.background;
    scene.fog.color.copy(ending.fogColor);
    scene.fog.near = ending.fogNear;
    scene.fog.far = ending.fogFar;
    domainOverlay.style.display = 'none';
    refreshDomainHud();
}

function domainNearestTarget(range) {
    let nearest = null, distance = range;
    npcsList.forEach(npc => {
        if (!npc.isAlive || npc.isHavingHeartAttack || !domainContains(npc.mesh.position)) return;
        const next = player.position.distanceTo(npc.mesh.position);
        if (next < distance && !firstProjectileHit(player.position, npc.mesh.position, [], 0)) {
            distance = next;
            nearest = npc;
        }
    });
    return nearest;
}

function showDomainEffect(position, origin, ability, target, now) {
    const color = domainDefinitions[domain.style].color;
    const object = new THREE.Group();
    object.position.copy(position);
    const glow = new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 64), glow);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = playerFeetOffset + 0.12;
    object.add(ring);
    const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.91, 1, 48), glow.clone());
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = playerFeetOffset + 0.15;
    object.add(innerRing);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.1, 10, 12, 1, true), glow.clone());
    pillar.position.y = 4;
    pillar.visible = false;
    object.add(pillar);
    const shards = new THREE.Group();
    const shardGeometry = ability.form === 'cube' ? new THREE.BoxGeometry(0.4, 1.4, 0.4)
        : ability.form === 'clock' ? new THREE.TorusGeometry(0.45, 0.07, 6, 16)
        : new THREE.ConeGeometry(0.3, 1.4, 4);
    for (let i = 0; i < 10; i++) {
        const angle = i * Math.PI * 2 / 10;
        const shard = new THREE.Mesh(shardGeometry, glow);
        shard.position.set(Math.sin(angle) * 2.2, 1 + (i % 2) * 0.8, Math.cos(angle) * 2.2);
        shard.rotation.z = Math.PI / 3;
        shards.add(shard);
    }
    object.add(shards);
    const actors = [];
    const count = ability.form === 'clone' ? 3 : ability.form === 'dog' ? 2 : 1;
    for (let i = 0; i < count; i++) {
        let actor;
        if (ability.form === 'dog') actor = createDog();
        else if (ability.form === 'cow') actor = createCow();
        else if (ability.form === 'bird') actor = createBird();
        else if (ability.form === 'monster') { actor = createWhiteMonster(); actor.scale.setScalar(2.2); }
        else if (ability.form === 'clone') actor = createHuman(0x75d9f4, 0x225b75, true);
        else {
            let geometry;
            if (ability.form === 'cube') geometry = new THREE.BoxGeometry(1.3, 1.3, 1.3);
            else if (ability.form === 'prism' || ability.form === 'crystal') geometry = new THREE.OctahedronGeometry(1);
            else if (ability.form === 'spear' || ability.form === 'flame') geometry = new THREE.ConeGeometry(0.6, 2.4, ability.form === 'spear' ? 4 : 7);
            else if (ability.form === 'clock') geometry = new THREE.TorusGeometry(1, 0.12, 8, 32);
            else geometry = new THREE.IcosahedronGeometry(1, 1);
            actor = new THREE.Mesh(geometry, glow.clone());
        }
        if (['dog', 'cow', 'bird', 'monster', 'clone'].includes(ability.form)) {
            const materialsSeen = new Set();
            const tint = new THREE.Color(color);
            actor.traverse(part => {
                if (!part.material) return;
                const materials = Array.isArray(part.material) ? part.material : [part.material];
                materials.forEach(material => {
                    if (materialsSeen.has(material)) return;
                    materialsSeen.add(material);
                    if (material.color) material.color.lerp(tint, 0.35);
                    material.transparent = true;
                    material.opacity = 0.7;
                    material.depthWrite = false;
                });
            });
        }
        if (ability.form === 'dog') actor.scale.setScalar(1.5);
        object.add(actor);
        actors.push({ mesh: actor, scale: actor.scale.clone() });
    }
    scene.add(object);
    const impactAt = now + 380;
    const lastImpact = impactAt + ((ability.waves || 1) - 1) * 300;
    const selfCast = Math.hypot(origin.x - position.x, origin.z - position.z) < 0.1;
    const summoned = ['dog', 'cow', 'bird', 'monster', 'clone'].includes(ability.form);
    const visualOffset = new THREE.Vector3();
    if (selfCast && summoned) {
        const forward = chronoDirection();
        const right = new THREE.Vector3(forward.z, 0, -forward.x);
        const directions = [forward, right, right.clone().negate(), forward.clone().negate()];
        const direction = directions.find(candidate => domainContains(position.clone().addScaledVector(candidate, 6)));
        if (direction) visualOffset.copy(direction).multiplyScalar(6);
    }
    domain.effects.push({
        object, ring, innerRing, pillar, shards, actors, origin: origin.clone(), target,
        visualOffset, selfCast, form: ability.form, radius: ability.radius || 2.5, start: now, impactAt, lastImpact,
        end: lastImpact + (ability.field ? 4000 : 850)
    });
}

function domainFreeze(npc) {
    if (!npc.isAlive) return;
    freezeChronoNpc(npc, false);
    domain.frozen.add(npc);
}

function domainHitArea(center, radius, damage, freeze, push) {
    npcsList.slice().forEach(npc => {
        if (!npc.isAlive || npc.isHavingHeartAttack || !domainContains(npc.mesh.position) ||
            Math.abs(npc.mesh.position.y - center.y) > 3 ||
            Math.hypot(npc.mesh.position.x - center.x, npc.mesh.position.z - center.z) > radius ||
            firstProjectileHit(center, npc.mesh.position, [], 0)) return;
        npc.isAggressive = true;
        if (damage > 0) damageNPC(npc, damage);
        if (!npc.isAlive) return;
        if (freeze) domainFreeze(npc);
        if (push) {
            const direction = npc.mesh.position.clone().sub(center);
            direction.y = 0;
            if (direction.lengthSq() > 0) {
                const distanceFromCenter = direction.length();
                direction.normalize();
                if (push < 0) direction.negate();
                const limit = push < 0 ? Math.min(-push, Math.max(0, distanceFromCenter - 0.8)) : push;
                const distance = chronoSafeDistance(npc.mesh.position, direction, limit);
                const destination = npc.mesh.position.clone().addScaledVector(direction, distance);
                if (domainContains(destination)) npc.mesh.position.copy(destination);
            }
        }
    });
}

function domainFreezePath(start, end, damage) {
    const dx = end.x - start.x, dz = end.z - start.z;
    const lengthSq = dx * dx + dz * dz;
    npcsList.slice().forEach(npc => {
        if (!npc.isAlive || !domainContains(npc.mesh.position) || Math.abs(npc.mesh.position.y - start.y) > 2.8) return;
        const t = lengthSq ? THREE.MathUtils.clamp(((npc.mesh.position.x - start.x) * dx + (npc.mesh.position.z - start.z) * dz) / lengthSq, 0, 1) : 0;
        const closest = new THREE.Vector3(start.x + dx * t, start.y, start.z + dz * t);
        if (Math.hypot(npc.mesh.position.x - closest.x, npc.mesh.position.z - closest.z) <= 1.15 &&
            !firstProjectileHit(closest, npc.mesh.position, [], 0)) {
            npc.isAggressive = true;
            if (damage > 0) damageNPC(npc, damage);
            if (npc.isAlive) domainFreeze(npc);
        }
    });
}

function useDomainAbility(slot) {
    const now = performance.now();
    if (!domain || now >= domain.endsAt) { endDomain(); refreshStyleHud(); return; }
    const ability = domainDefinitions[domain.style].abilities[slot - 1];
    if (now < domain.cooldowns[slot - 1]) return;
    const origin = player.position.clone();
    let center = origin.clone(), target = null;
    if (ability.type === 'target' || ability.type === 'targetArea') {
        target = domainNearestTarget(ability.range);
        if (!target) {
            showTemporaryText('No enemy in range inside the domain', domainDefinitions[domain.style].color, 20, 1200);
            return;
        }
        center = target.mesh.position.clone();
    } else if (ability.type === 'blink') {
        const start = player.position.clone();
        const direction = chronoDirection();
        let distance = chronoSafeDistance(start, direction, ability.distance);
        while (distance > 0 && !domainContains(start.clone().addScaledVector(direction, distance))) distance = Math.max(0, distance - 0.2);
        if (distance < 0.1) {
            showTemporaryText('No room to move', domainDefinitions[domain.style].color, 20, 1200);
            return;
        }
        player.position.addScaledVector(direction, distance);
        center = player.position.clone();
        if (ability.freezePath) domainFreezePath(start, center, ability.damage);
    }
    if (!ability.freezePath) {
        for (let wave = 0; wave < (ability.waves || 1); wave++) {
            domain.queued.push({ at: now + 380 + wave * 300, ability, wave, center: center.clone(), origin, target });
        }
    }
    showDomainEffect(center, origin, ability, ability.type === 'target' ? target : null, now);
    domain.cooldowns[slot - 1] = now + ability.cooldown;
    lastCombatTime = Date.now();
    playDomainGesture(slot, domain.style);
    animateSlotPress('slot' + slot);
    refreshStyleHud();
}

function updateDomainEffect(effect, now) {
    if (effect.target && effect.target.isAlive && domainContains(effect.target.mesh.position)) {
        effect.object.position.copy(effect.target.mesh.position);
    }
    const charge = THREE.MathUtils.clamp((now - effect.start) / (effect.impactAt - effect.start), 0, 1);
    const afterImpact = now - effect.impactAt;
    const pulse = afterImpact >= 0 && now <= effect.lastImpact + 260
        ? Math.max(0, 1 - ((afterImpact % 300) / 300)) : 0;
    effect.ring.scale.setScalar(effect.radius * (0.45 + charge * 0.55 + pulse * 0.15));
    effect.innerRing.scale.setScalar(effect.radius * (0.3 + charge * 0.45));
    effect.innerRing.rotation.z += 0.04;
    effect.ring.material.opacity = 0.35 + charge * 0.35;
    effect.innerRing.material.opacity = 0.35 + pulse * 0.5;
    effect.pillar.visible = afterImpact >= 0 && pulse > 0;
    effect.pillar.scale.set(1 + pulse * 1.3, 0.35 + pulse * 0.65, 1 + pulse * 1.3);
    effect.pillar.material.opacity = pulse * 0.55;
    effect.shards.rotation.y += 0.04 + charge * 0.04;
    effect.shards.scale.setScalar(0.55 + charge * 0.25 + pulse * 0.15);
    const start = effect.origin.clone().sub(effect.object.position);
    effect.actors.forEach((entry, index) => {
        const actor = entry.mesh;
        const angle = index * Math.PI * 2 / effect.actors.length;
        const spread = effect.actors.length > 1 ? 1.4 : 0;
        const offsetWeight = effect.selfCast ? 1 : charge;
        actor.position.set(
            start.x * (1 - charge) + effect.visualOffset.x * offsetWeight + Math.sin(angle) * (spread + (1 - charge) * 2),
            start.y * (1 - charge) + Math.sin(charge * Math.PI) * 2,
            start.z * (1 - charge) + effect.visualOffset.z * offsetWeight + Math.cos(angle) * (spread + (1 - charge) * 2)
        );
        if (effect.form === 'dog' || effect.form === 'cow') actor.position.y += playerFeetOffset;
        else if (effect.form === 'bird') actor.position.y += 3 - charge * 2;
        else if (effect.form !== 'clone' && effect.form !== 'monster') actor.position.y += 1;
        const motion = Math.sin((now - effect.start) * 0.02 + index);
        if (effect.form === 'dog') {
            for (let i = 2; i < 6; i++) actor.children[i].rotation.x = motion * (i % 2 ? 0.7 : -0.7);
        } else if (effect.form === 'cow') {
            for (let i = 5; i < 9; i++) actor.children[i].rotation.x = motion * (i % 2 ? 0.6 : -0.6);
        } else if (effect.form === 'bird') {
            actor.children[1].rotation.z = motion * 0.3;
        } else if (effect.form === 'clone' || effect.form === 'monster') {
            actor.userData.leftArm.rotation.x = motion * 0.8 - pulse;
            actor.userData.rightArm.rotation.x = -motion * 0.8 - pulse;
            actor.userData.leftLeg.rotation.x = -motion * 0.5;
            actor.userData.rightLeg.rotation.x = motion * 0.5;
        } else {
            actor.rotation.y += 0.08;
            actor.rotation.x += 0.05;
        }
        const fade = THREE.MathUtils.clamp((Math.min(effect.end, effect.lastImpact + 700) - now) / 300, 0, 1);
        actor.scale.copy(entry.scale).multiplyScalar((0.6 + charge * 0.4 + pulse * 0.2) * fade);
    });
}

function updateDomain(now, simulate = true) {
    if (!domain) return;
    if (now >= domain.endsAt) {
        endDomain();
        refreshStyleHud();
        return;
    }
    const delta = Math.max(0, now - domain.lastUpdate);
    domain.lastUpdate = now;
    if (!simulate) {
        domain.queued.forEach(attack => { attack.at += delta; });
        domain.fields.forEach(field => { field.next += delta; field.end += delta; });
        domain.effects.forEach(effect => {
            effect.start += delta; effect.impactAt += delta; effect.lastImpact += delta; effect.end += delta;
        });
        refreshDomainHud();
        return;
    }
    domain.arena.decorations.rotation.y += 0.0015;
    for (let i = 0; i < domain.queued.length;) {
        const attack = domain.queued[i];
        if (now < attack.at) { i++; continue; }
        domain.queued.splice(i, 1);
        const ability = attack.ability;
        if (ability.type === 'target') {
            const target = attack.target;
            if (target.isAlive && !target.isHavingHeartAttack && domainContains(target.mesh.position) &&
                attack.origin.distanceTo(target.mesh.position) <= ability.range &&
                !firstProjectileHit(attack.origin, target.mesh.position, [], 0)) {
                target.isAggressive = true;
                damageNPC(target, ability.damage);
                if (ability.freeze && target.isAlive) domainFreeze(target);
            }
        } else {
            domainHitArea(attack.center, ability.radius, ability.damage, ability.freeze, ability.push);
        }
        if (attack.wave === 0 && ability.healing) {
            playerHealth = Math.min(100, playerHealth + ability.healing);
            playerHealthUI.innerText = 'PLAYER HEALTH: ' + Math.floor(playerHealth);
        }
        if (attack.wave === 0 && ability.field) {
            domain.fields.push({ center: attack.center.clone(), radius: ability.radius, damage: ability.field, next: now + 1000, end: now + 4000 });
        }
    }
    for (let i = domain.fields.length - 1; i >= 0; i--) {
        const field = domain.fields[i];
        if (now >= field.end) { domain.fields.splice(i, 1); continue; }
        if (now >= field.next) {
            domainHitArea(field.center, field.radius, field.damage, false, 0);
            field.next = now + 1000;
        }
    }
    for (let i = domain.effects.length - 1; i >= 0; i--) {
        const effect = domain.effects[i];
        if (now >= effect.end) {
            removeAbilityObject(effect.object);
            domain.effects.splice(i, 1);
        } else {
            updateDomainEffect(effect, now);
        }
    }
    refreshDomainHud();
}

function activateDamageAura() {
    if (isAuraActive) return;
    isAuraActive = true;
    playActionGesture('cast');
    auraTimer = Date.now() + 15000; 
    auraDamageTick = Date.now() + 1000;
    
    const ringGeo = new THREE.TorusGeometry(3.5, 0.07, 12, 50);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xaa43ea, transparent: true, opacity: 0.65, depthWrite: false });
    auraMesh = new THREE.Mesh(ringGeo, ringMat);
    const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.9, 0.045, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0xe7a6ff, transparent: true, opacity: 0.7, depthWrite: false })
    );
    auraMesh.add(innerRing);
    auraMesh.rotation.x = Math.PI / 2;
    scene.add(auraMesh);
    showTemporaryText("DAMAGE AURA ON!", "#aa00ff", 40, 1500);
}

function spawnTriangle() {
    if (isTriangleMode) return;
    isTriangleMode = true;
    triangleScale = 1.0;
    playActionGesture('cast');
    
    const coneGeo = new THREE.ConeGeometry(0.5, 1.5, 3);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xff0055, emissive: 0x550011 });
    activeTriangle = new THREE.Mesh(coneGeo, coneMat);
    activeTriangle.add(new THREE.LineSegments(
        new THREE.EdgesGeometry(coneGeo),
        new THREE.LineBasicMaterial({ color: 0xffb3d2, transparent: true, opacity: 0.8 })
    ));
    scene.add(activeTriangle);
}

function shootTriangleAtTarget() {
    if (!isTriangleMode || !activeTriangle) return;
    
    let target = getClosestNPC(40);
    if (!target) {
        showTemporaryText("NO TARGET!", "#ff0000", 30, 1000);
        return;
    }
    
    activeTriangle.userData = { targetNPC: target, speed: 0.8 };
    flyingTriangles.push(activeTriangle);
    activeTriangle = null;
    isTriangleMode = false;
    playActionGesture('throw');
}

function shootKnockbackArrow() {
    if (isReloadingArrows) {
        showTemporaryText("RELOADING ARROWS...", "#00ffcc", 30, 1000);
        return;
    }
    if (arrowAmmo <= 0) return;
    playActionGesture('aim');
    
    const arrowGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8);
    const arrowMat = new THREE.MeshStandardMaterial({ color: 0x00ffcc });
    const arrow = new THREE.Mesh(arrowGeo, arrowMat);
    
    arrow.position.copy(player.position); 
    arrow.position.y += 1.2;
    
    let dir = new THREE.Vector3(); 
    camera.getWorldDirection(dir);
    dir.y = 0; dir.normalize();
    
    arrow.userData = { dir: dir, distanceTravelled: 0 };
    arrow.rotation.x = Math.PI / 2;
    arrow.rotation.z = Math.atan2(dir.x, dir.z);
    
    scene.add(arrow); 
    activeArrows.push(arrow); 
    lastCombatTime = Date.now();
    
    arrowAmmo--;
    ammoDiv.innerText = "ARROWS: " + arrowAmmo + " / 3";
    
    if (arrowAmmo <= 0) {
        isReloadingArrows = true;
        showTemporaryText("RELOADING ARROWS...", "#00ffcc", 30, 2000);
        startCooldown('DestructiveShapes', 4);
        setTimeout(() => {
            arrowAmmo = 3; 
            if (activeStyle === 'DestructiveShapes' && isArrowMode) ammoDiv.innerText = "ARROWS: 3 / 3"; 
            isReloadingArrows = false;
        }, cooldownMaxes['DestructiveShapes'][4]);
    }
}

function performPunch() {
    if (isPunching || isZAttacking || isAtomicAttacking || isWritingDeathNote || isRolling || isTriangleMode) return;
    
    if (Date.now() > playerComboTimer) {
        consecutivePlayerHits = 0;
    }

    isPunching = true; 
    punchTimer = 0; 
    lastCombatTime = Date.now();
    playerAttackType = (playerAttackType + 1) % 3;

    let dmgMultiplier = isSharinganActive ? 1.5 : 1.0;
    let hitAnything = false;

    let baseDamage = purpleSwordActive ? 20 : 10;
    let extraDamage = 0;
    if (consecutivePlayerHits >= 4) {
        extraDamage = (consecutivePlayerHits - 3) * 5;
    }
    let finalDamage = (baseDamage + extraDamage) * dmgMultiplier;

    npcsList.forEach(npcObj => {
        if (npcObj.isAlive && !npcObj.isHavingHeartAttack) {
            if (isMeleeHit(player, npcObj.mesh, 2.5)) { 
                npcObj.isAggressive = true; 
                hitAnything = true;
                damageNPC(npcObj, finalDamage); 
                lastAttackedNPC = npcObj;
            }
        }
    });

    if (activeWhiteMonster && player.position.distanceTo(activeWhiteMonster.position) < 3.5) {
        hitAnything = true;
        whiteMonsterHealth -= finalDamage;
        const monster = activeWhiteMonster;
        setHumanColor(monster, 0xff0000);
        setTimeout(() => { if (activeWhiteMonster === monster) setHumanColor(monster, 0xffffff); }, 200);
    }

    if (hitAnything) {
        if (purpleSwordActive) showMeleeArc();
        consecutivePlayerHits++;
        playerComboTimer = Date.now() + 2000; 
        if (extraDamage > 0) {
            showTemporaryText("COMBO DAMAGE +" + extraDamage + "!", "#ffaa00", 35, 800);
        }
    }
}

function spawnClones() {
    if (isAtomicAttacking || isWritingDeathNote) return;
    playActionGesture('cast');
    clearTimeout(cloneTimer);
    clearAbilityObjects(clones);
    const clone1 = createHuman(0x2244aa, 0x111111, true); const clone2 = createHuman(0x2244aa, 0x111111, true);
    scene.add(clone1, clone2); clones.push(clone1, clone2);
    cloneTimer = setTimeout(() => { clearAbilityObjects(clones); cloneTimer = null; }, 10000);
}

function shootSmallSword() {
    if (isReloadingSwords) return;
    playActionGesture('throw');
    
    const sword = createWeapon('kunai');
    sword.position.copy(player.position); sword.position.y += 0.8; 
    let dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    dir.y = 0; dir.normalize();
    sword.userData.dir = dir;
    sword.userData.distanceTravelled = 0;
    sword.rotation.x = Math.PI / 2; sword.rotation.z = -Math.atan2(dir.x, dir.z);
    scene.add(sword); thrownSwords.push(sword); lastCombatTime = Date.now();
    
    cloningAmmo--; 
    ammoDiv.innerText = "SWORDS: " + cloningAmmo + " / 30";
    
    if (cloningAmmo <= 0) {
        isReloadingSwords = true;
        showTemporaryText("RELOADING...", "#ffaa00", 30, 2000);
        startCooldown('Cloning', 2);
        setTimeout(() => {
            cloningAmmo = 30; if(activeStyle==='Cloning') ammoDiv.innerText = "SWORDS: 30 / 30"; isReloadingSwords = false;
        }, cooldownMaxes['Cloning'][2]);
    }
}

function shootEnergyBall() {
    playActionGesture('cast');
    const ballGeo = new THREE.SphereGeometry(0.3, 16, 16);
    const ballMat = new THREE.MeshBasicMaterial({ color: 0x83eeff });
    const ball = new THREE.Mesh(ballGeo, ballMat);
    const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x00bfff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ball.add(halo);
    ball.position.copy(player.position); ball.position.y += 0.8; 
    let dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    dir.y = 0; dir.normalize();
    ball.userData = { dir: dir };
    scene.add(ball); energyBalls.push(ball); lastCombatTime = Date.now();
}

function createCrowMesh() {
    const group = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(0.3, 0.3, 0.6);
    const bodyMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    group.add(body);
    
    const wingGeo = new THREE.BoxGeometry(0.8, 0.05, 0.3);
    const wing = new THREE.Mesh(wingGeo, bodyMat);
    wing.position.y = 0.1;
    group.add(wing);
    
    const beakGeo = new THREE.ConeGeometry(0.08, 0.2, 4);
    const beakMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
    const beak = new THREE.Mesh(beakGeo, beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0, 0.4); 
    group.add(beak);
    
    return group;
}

function activateSharingan() {
    isSharinganActive = true; sharinganTimer = Date.now() + 15000; 
    playActionGesture('cast');
    sharinganOverlay.style.display = 'block';
    showTemporaryText("SHARINGAN ACTIVE!", "#ff0000", 50, 2000);
    lastCombatTime = Date.now();

    hoveringCrows.forEach(c => scene.remove(c));
    hoveringCrows = [];
    for(let i=0; i<10; i++) {
        const crow = createCrowMesh();
        scene.add(crow);
        hoveringCrows.push(crow);
    }
}

function startZCharge() {
    if (isZAttacking || isAtomicAttacking || isWritingDeathNote) return;
    isZAttacking = true; isZCharging = true; zStage = "charging"; cubeScale = 0.5; cubeGrowthDirection = 1;
    lastCombatTime = Date.now(); 
    const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
    const cubeMat = new THREE.MeshStandardMaterial({ color: 0x8a2be2, emissive: 0x4b0082, roughness: 0.2 });
    purpleCube = new THREE.Mesh(cubeGeo, cubeMat); scene.add(purpleCube);
}

function releaseZAttack() {
    if (!isZCharging) return; isZCharging = false; zStage = "falling";
}

function performAtomicAttack() {
    if (isAtomicAttacking || isZAttacking || isWritingDeathNote) return;
    isAtomicAttacking = true; isLaserExpanding = false; lastCombatTime = Date.now(); 
    const attackOrigin = new THREE.Vector3().copy(player.position);
    scene.background = new THREE.Color(0xeeeeff); light.color.setHex(0xd8b4fe); light.intensity = 5.0;
    ambientLight.color.setHex(0xa78bfa); ambientLight.intensity = 3.0;
    showTemporaryText("I am... ATOMIC", '#c084fc', 22, 3500);

    atomicAttackTimer = setTimeout(() => {
        scene.background = new THREE.Color(0x2e1065); 
        laserRadius = 0.5;
        const laserGeo = new THREE.CylinderGeometry(1, 1, 3.5, 32, 1, true);
        const laserMat = new THREE.MeshBasicMaterial({ color: 0xbf55ec, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
        atomicLaserRing = new THREE.Mesh(laserGeo, laserMat); atomicLaserRing.position.copy(attackOrigin).y = 1.5; scene.add(atomicLaserRing);

        const domeGeo = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
        const domeMat = new THREE.MeshBasicMaterial({ color: 0x9333ea, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
        atomicDome = new THREE.Mesh(domeGeo, domeMat); atomicDome.position.copy(attackOrigin).y = 0; scene.add(atomicDome);
        
        isLaserExpanding = true; 

        atomicAttackTimer = setTimeout(() => {
            endAtomicAttack();
            milkText.style.display = 'none';
        }, 2000);
    }, 1500);
}

function teleportToClosestEntity() {
    let target = getClosestNPC(999);
    if (!target) return false;
    playActionGesture('throw');
    const angle = target.mesh.rotation.y;
    player.position.copy(target.mesh.position);
    player.position.x -= Math.sin(angle) * 1.5; player.position.z -= Math.cos(angle) * 1.5;
    player.position.y = target.mesh.position.y;
    createExplosion(player.position, 0x8a2be2, 15, 0.1);
    lastCombatTime = Date.now();
    return true;
}

let activePurpleCircles = [];
function performPurpleCircleAttack() {
    let combatTarget = null; let closestDist = 25;
    npcsList.forEach(npcObj => {
        if (npcObj.isAlive && npcObj.isAggressive) {
            let dist = player.position.distanceTo(npcObj.mesh.position);
            if (dist < closestDist) { closestDist = dist; combatTarget = npcObj; }
        }
    });

    if (!combatTarget) return false;
    
    if (!isPlayerInvulnerable) {
        playerHealth -= 50; if (playerHealth <= 0) playerHealth = 0;
        playerHealthUI.innerText = "PLAYER HEALTH: " + playerHealth;
        if (playerHealth <= 0) { deathManager.triggerDeath(player, playerHealthUI, showTemporaryText); return true; }
    }

    playActionGesture('cast');
    const circleGeo = new THREE.CylinderGeometry(2, 2, 0.2, 32);
    const circleMat = new THREE.MeshBasicMaterial({ color: 0x8a2be2, transparent: true, opacity: 0.7 });
    const circle = new THREE.Mesh(circleGeo, circleMat);
    const rim = new THREE.Mesh(
        new THREE.TorusGeometry(2, 0.09, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0xe9a4ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    rim.rotation.x = Math.PI / 2;
    circle.add(rim);
    circle.position.copy(combatTarget.mesh.position).y = 15; scene.add(circle);

    activePurpleCircles.push({ mesh: circle, targetNPC: combatTarget, stage: "falling" });
    lastCombatTime = Date.now(); return true;
}

function useDeathNote() {
    if (isWritingDeathNote || isAtomicAttacking || isZAttacking) return;
    if (deathNoteCooldown) return;
    let targetNPC = getClosestNPC(25); if (!targetNPC) return;
    isWritingDeathNote = true; deathNoteTimer = 0; deathNoteCooldown = true; deathNotebook.visible = true; 
    currentDeathNoteTarget = targetNPC; lastCombatTime = Date.now(); 
    setTimeout(() => { deathNoteCooldown = false; }, 5000);
}

function getClosestNPC(maxDistance) {
    let target = null; let closestDist = maxDistance;
    npcsList.forEach(npcObj => {
        if (npcObj.isAlive && !npcObj.isHavingHeartAttack) {
            let dist = player.position.distanceTo(npcObj.mesh.position);
            if (dist < closestDist) { closestDist = dist; target = npcObj; }
        }
    });
    return target;
}

let temporaryTextTimer = null;
function showTemporaryText(msg, color, size = 40, time = 1500) {
    milkText.style.display = 'block'; milkText.style.color = color.toLowerCase() === '#000000' ? '#e5e7eb' : color; milkText.style.fontSize = Math.max(14, Math.min(22, size * 0.55)) + 'px'; milkText.innerText = msg;
    clearTimeout(temporaryTextTimer);
    temporaryTextTimer = setTimeout(() => { milkText.style.display = 'none'; }, time);
}

function damageNPC(npcObj, amount) {
    if (!npcObj.isAlive) return;
    if (amount > 0) gainDomainCharge(Math.min(8, Math.min(amount, npcObj.health) * 0.2));
    npcObj.health -= amount; if (npcObj.health < 0) npcObj.health = 0;
    if (amount > 0 && npcObj.chronoFreeze && npcObj.chronoFreeze.untilHit) thawChronoNpc(npcObj);
    npcObj.hitAt = performance.now();
    const mesh = npcObj.mesh; const originalColor = mesh.userData.shirtColor;
    setHumanColor(mesh, 0xff0000);
    setTimeout(() => {
        if (mesh && npcObj.isAlive && npcObj.freezeTimer <= 0) {
            setHumanColor(mesh, isChronoFrozen(npcObj) ? 0x80d9ed : originalColor);
        }
    }, 200);
    lastAttackedNPC = npcObj;
    if (npcObj.health <= 0) triggerNPCDeath(npcObj);
}

function triggerNPCDeath(npcObj) {
    gainDomainCharge(4);
    const weapons = [];
    npcObj.mesh.traverse(object => { if (object.userData.weaponKey) weapons.push(object); });
    weapons.forEach(releaseWeapon);
    npcObj.isAlive = false; scene.remove(npcObj.mesh); const idx = npcsList.indexOf(npcObj); if (idx > -1) npcsList.splice(idx, 1);
    if (npcObj.avatar) npcObj.avatar.materials.forEach(entry => entry.material.dispose());
    
    for (let i = activeCows.length - 1; i >= 0; i--) {
        if (activeCows[i].mesh.position.distanceTo(npcObj.mesh.position) < 2.0) { 
            scene.remove(activeCows[i].mesh); 
            activeCows.splice(i, 1); 
        }
    }
    
    if (npcObj.type === 'bandit') {
        setTimeout(() => { spawnBandit(); }, 40000); 
    } else {
        setTimeout(() => { spawnNewNPC(); }, 4000);
    }
}

function spawnCowAt(x, z) {
    const cow = createCow(); 
    cow.position.set(x, 1.05, z); 
    scene.add(cow); 
    
    activeCows.push({
        mesh: cow,
        speed: 0.1,
        nextAttack: 0,
        lifeTimer: Date.now() + 20000
    });
}

function triggerExplodeCommand() {
    let target = getClosestNPC(30); if (!target) return;
    playActionGesture('cast');
    createExplosion(target.mesh.position, 0xff4400, 25, 0.2); damageNPC(target, 40); lastCombatTime = Date.now();
}

function triggerStopCommand() {
    let target = getClosestNPC(30); if (!target) return; lastCombatTime = Date.now();
    playActionGesture('cast');
    shoutRing.position.copy(player.position).y = 0.5; shoutRing.scale.set(1, 1, 1);
    shoutRing.material.opacity = 0.8; shoutRing.visible = true; target.freezeTimer = 3.0; setHumanColor(target.mesh, 0x00ffff);
}

function triggerFaaaaaCommand() {
    lastCombatTime = Date.now();
    playActionGesture('cast');
    npcsList.forEach(npcObj => {
        if (npcObj.isAlive) {
            let dist = player.position.distanceTo(npcObj.mesh.position);
            if (dist <= 25) { npcObj.nerfTimer = 15.0; createExplosion(npcObj.mesh.position, 0x8800ff, 10, 0.1); }
        }
    });
}

function triggerDragonCrackCommand() {
    let target = getClosestNPC(25); if (!target) return;
    playActionGesture('cast');
    lastCombatTime = Date.now(); target.isFlyingUp = true; target.dragonCrackActive = true; target.flyTimer = 0; target.mesh.position.y = 1.05;
}

// Cursed Animals
function triggerFourCows() {
    lastCombatTime = Date.now();
    playActionGesture('cast');
    for (let i = 0; i < 4; i++) {
        spawnCowAt(player.position.x + (Math.random() - 0.5) * 8, player.position.z + (Math.random() - 0.5) * 8);
    }
}

function triggerDogs() {
    lastCombatTime = Date.now();
    playActionGesture('cast');
    for (let i = 0; i < 2; i++) {
        const dog = createDog();
        dog.position.set(player.position.x + (Math.random() - 0.5) * 4, 1.05, player.position.z + (Math.random() - 0.5) * 4);
        scene.add(dog);
        activeDogs.push({ mesh: dog, speed: 0.15, nextAttack: 0, lifeTimer: Date.now() + 20000 });
    }
}

function triggerBird() {
    if (isRidingBird) return;
    lastCombatTime = Date.now();
    playActionGesture('cast');
    const bird = createBird();
    bird.position.copy(player.position);
    scene.add(bird);
    activeBird = bird;
    isRidingBird = true;
    birdTimer = Date.now() + 7000;
}

function triggerWhiteMonster() {
    if (activeWhiteMonster) return;
    playActionGesture('cast');
    lastCombatTime = Date.now();
    activeWhiteMonster = createWhiteMonster();
    activeWhiteMonster.position.copy(player.position);
    activeWhiteMonster.position.x += 3;
    activeWhiteMonster.position.y = 1.05;
    activeWhiteMonster.userData.nextAttack = 0;
    whiteMonsterHealth = 120;
    whiteMonsterTimer = Date.now() + 20000;
    monsterRockTimer = Date.now() + 10000;
    scene.add(activeWhiteMonster);
}

function createWhiteMonster() {
    const group = new THREE.Group();
    
    // Massive Bulky Torso
    const torsoGeo = new THREE.BoxGeometry(2.5, 2.2, 1.5);
    const torsoMat = new THREE.MeshStandardMaterial({ color: 0xe0e0e0, roughness: 1.0 });
    const torso = new THREE.Mesh(torsoGeo, torsoMat);
    torso.position.y = 1.1; 
    group.add(torso);

    // Monster Head
    const headGeo = new THREE.BoxGeometry(1.2, 1.2, 1.3);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 2.7; 
    group.add(head);

    // Glowing Red Eyes
    const eyeGeo = new THREE.BoxGeometry(0.3, 0.2, 0.1);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat); 
    leftEye.position.set(-0.3, 0.1, 0.66); 
    head.add(leftEye);
    
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat); 
    rightEye.position.set(0.3, 0.1, 0.66); 
    head.add(rightEye);

    // Legs
    const legGeo = new THREE.BoxGeometry(1.0, 1.8, 1.0);
    const legMat = new THREE.MeshStandardMaterial({ color: 0xcccccc });
    const leftLeg = new THREE.Mesh(legGeo, legMat); 
    leftLeg.position.set(-0.7, -0.9, 0); 
    group.add(leftLeg);
    
    const rightLeg = new THREE.Mesh(legGeo, legMat); 
    rightLeg.position.set(0.7, -0.9, 0); 
    group.add(rightLeg);

    // Elongated, Thick Arms
    const armGeo = new THREE.BoxGeometry(0.8, 2.6, 0.8);
    const leftArm = new THREE.Mesh(armGeo, torsoMat); 
    leftArm.position.set(-1.8, 0.5, 0); 
    group.add(leftArm);
    
    const rightArm = new THREE.Mesh(armGeo, torsoMat); 
    rightArm.position.set(1.8, 0.5, 0); 
    group.add(rightArm);

    // Pack data for animations
    group.userData = { torso, head, leftLeg, rightLeg, leftArm, rightArm, shirtColor: 0xe0e0e0 };
    group.scale.set(3.5, 3.5, 3.5);
    group.userData.nextAttack = 0;
    
    return group;
}


// ==========================================
// 6. ניהול מקלדת ואירועים 
// ==========================================
let velocityY = 0; const gravity = -0.01; const jumpForce = 0.22; let isGrounded = true; 
const keys = { KeyW: false, KeyS: false, KeyA: false, KeyD: false, Space: false, ShiftLeft: false };
let lastPunchTime = 0; 

window.addEventListener('mousedown', (e) => {
    if (!deathManager.canAction() || isFMenuOpen) return;
    if (activeStyle === 'Chrono' && chronoDash) return;
    if (e.button === 0 && activeStyle === 'Chrono' && chronoAim) {
        if (!chronoAim.charging) {
            chronoAim.charging = true;
            chronoAim.started = performance.now();
        }
        e.preventDefault();
        return;
    }
    
    if (e.button === 0) { 
        if (activeStyle === 'DestructiveShapes') {
            if (isTriangleMode && activeTriangle) {
                triangleScale += 0.5;
                activeTriangle.scale.set(triangleScale, triangleScale, triangleScale);
                return;
            }
            if (isArrowMode) {
                shootKnockbackArrow();
                return;
            }
        }
        
        if (activeStyle === 'Cloning' && cloningSwordsEquipped) {
            if (cloningAmmo > 0) { shootSmallSword(); } 
            else { showTemporaryText("RELOADING...", "#ff0000", 30, 1000); }
            return; 
        }
        
        const currentTime = Date.now();
        if (currentTime - lastPunchTime >= 250 && !isTriangleMode && !isArrowMode && !isShadowDash) { 
            performPunch(); lastPunchTime = currentTime; 
        }
        
    } else if (e.button === 2) { 
        if (Date.now() < landedTimer && !isShadowDash) {
            isShadowDash = true;
            shadowDashTimer = Date.now() + 5000;
            player.visible = false;
            if (!shadowMesh) {
                const sGeo = new THREE.SphereGeometry(0.6, 16, 16);
                const sMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
                shadowMesh = new THREE.Mesh(sGeo, sMat);
                scene.add(shadowMesh);
            }
            shadowMesh.visible = true;
            showTemporaryText("SHADOW DASH!", "#000000", 40, 1000);
            return;
        }

        if (activeStyle === 'DestructiveShapes' && isTriangleMode && activeTriangle) {
            shootTriangleAtTarget();
            return;
        }
        
        if (activeStyle === 'Cloning' && isSharinganActive && hoveringCrows.length > 0) {
            let dir = new THREE.Vector3(); camera.getWorldDirection(dir);
            dir.y = 0; dir.normalize();
            let targetPos = new THREE.Vector3().copy(player.position).addScaledVector(dir, 20);
            targetPos.y = currentFloorHeight + 1.0;

            hoveringCrows.forEach(crow => {
                crow.userData = { target: targetPos, life: 300 }; 
                activeCrowsSet.push(crow);
            });
            hoveringCrows = []; 
        }
    }
});

window.addEventListener('mouseup', (e) => {
    if (e.button === 0 && activeStyle === 'Chrono' && chronoAim && chronoAim.charging) {
        if (deathManager.canAction() && !isFMenuOpen) launchChronoDash();
        else cancelChronoAim();
    }
});

window.addEventListener('blur', () => {
    if (chronoAim && chronoAim.charging) cancelChronoAim();
});

window.addEventListener('keydown', (e) => {
    if (!deathManager.canAction()) return;
    if (e.code === 'KeyF') { e.preventDefault(); toggleFMenu(); return; }
    if (isFMenuOpen) return;
    if (domain && performance.now() >= domain.endsAt) {
        endDomain();
        refreshStyleHud();
    }
    if (e.code === 'KeyG') {
        if (!e.repeat) startDomain();
        return;
    }
    if (domain && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
        if (!e.repeat) useDomainAbility(Number(e.code.slice(-1)));
        return;
    }
    if (activeStyle === 'Chrono' && e.code === 'Escape' && chronoAim) {
        cancelChronoAim();
        return;
    }
    if (activeStyle === 'Chrono' && chronoDash) return;

    if (e.code in keys) {
        if (e.code === 'Space' && isGrounded && !isZAttacking && !isAtomicAttacking && !isWritingDeathNote) {
            if (activeStyle === 'Atomic' && purpleSwordActive) spawnPurpleBeam();
        }
        keys[e.code] = true;
    }

    if (e.code === 'KeyX' && isGrounded && !isRolling && !isZAttacking && !isWritingDeathNote && !isTriangleMode && !isArrowMode && !isShadowDash) {
        isRolling = true; rollTimer = 0;
        let rightVector = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraYaw);
        if (keys.KeyA) rightVector.negate(); 
        rollDirection.copy(rightVector).normalize();
    }

    if (activeStyle === 'Chrono' && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
        if (e.repeat) return;
        const slot = Number(e.code.slice(-1));
        if (slot !== 1) cancelChronoAim();
        if (slot === 1 && chronoAim) { cancelChronoAim(); return; }
        if (isOnCooldown('Chrono', slot)) return;
        animateSlotPress('slot' + slot);
        if (slot === 1) beginChronoAim();
        else if (slot === 2) performChronoSlam();
        else if (slot === 3) beginChronoThrow();
        else startChronoSlow();
        return;
    }

    if (e.code === 'Digit1') {
        if (activeStyle === 'DestructiveShapes') {
            if (!isOnCooldown('DestructiveShapes', 1) && !isZAttacking) { is1Pressed = true; startZCharge(); }
        } else {
            if (!isOnCooldown(activeStyle, 1)) {
                animateSlotPress('slot1');
                if (activeStyle === 'Explosion') { triggerExplodeCommand(); startCooldown('Explosion', 1); }
                else if (activeStyle === 'Atomic') { performAtomicAttack(); startCooldown('Atomic', 1); }
                else if (activeStyle === 'Cloning') { spawnClones(); startCooldown('Cloning', 1); }
                else if (activeStyle === 'CursedAnimals') { triggerFourCows(); startCooldown('CursedAnimals', 1); }
            }
        }
        return;
    }

    if (e.code === 'Digit2') {
        if (!isOnCooldown(activeStyle, 2)) {
            animateSlotPress('slot2');
            if (activeStyle === 'Explosion') { triggerStopCommand(); startCooldown('Explosion', 2); }
            else if (activeStyle === 'Atomic') { equipPurpleSword(); startCooldown('Atomic', 2); }
            else if (activeStyle === 'DestructiveShapes') { activateDamageAura(); startCooldown('DestructiveShapes', 2); }
            else if (activeStyle === 'Cloning') {
                if (e.repeat) return;
                cloningSwordsEquipped = !cloningSwordsEquipped;
                if (cloningSwordsEquipped) gainDomainToggleCharge();
                ammoDiv.style.display = cloningSwordsEquipped ? 'block' : 'none';
                ammoDiv.innerText = "SWORDS: " + cloningAmmo + " / 30";
            }
            else if (activeStyle === 'CursedAnimals') { triggerDogs(); startCooldown('CursedAnimals', 2); }
        }
        return;
    }

    if (e.code === 'Digit3') {
        if (!isOnCooldown(activeStyle, 3)) {
            animateSlotPress('slot3');
            if (activeStyle === 'Explosion') { triggerFaaaaaCommand(); startCooldown('Explosion', 3); }
            else if (activeStyle === 'Atomic') { if (teleportToClosestEntity()) startCooldown('Atomic', 3); }
            else if (activeStyle === 'DestructiveShapes') { spawnTriangle(); startCooldown('DestructiveShapes', 3); }
            else if (activeStyle === 'Cloning') { shootEnergyBall(); startCooldown('Cloning', 3); }
            else if (activeStyle === 'CursedAnimals') { triggerBird(); startCooldown('CursedAnimals', 3); }
        }
        return;
    }

    if (e.code === 'Digit4') {
        if (!isOnCooldown(activeStyle, 4)) {
            animateSlotPress('slot4');
            if (activeStyle === 'Explosion') { triggerDragonCrackCommand(); startCooldown('Explosion', 4); }
            else if (activeStyle === 'Atomic') { if (performPurpleCircleAttack()) startCooldown('Atomic', 4); }
            else if (activeStyle === 'DestructiveShapes') { 
                if (e.repeat) return;
                isArrowMode = !isArrowMode;
                if (isArrowMode) gainDomainToggleCharge();
                if (isArrowMode) {
                    ammoDiv.style.display = 'block';
                    ammoDiv.innerText = "ARROWS: " + arrowAmmo + " / 3";
                } else {
                    ammoDiv.style.display = 'none';
                }
            } 
            else if (activeStyle === 'Cloning') { activateSharingan(); startCooldown('Cloning', 4); }
            else if (activeStyle === 'CursedAnimals') { triggerWhiteMonster(); startCooldown('CursedAnimals', 4); }
        }
        return;
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code in keys) keys[e.code] = false;
    if (e.code === 'Digit1' && activeStyle === 'DestructiveShapes') {
        is1Pressed = false;
        if (isZCharging && cubeGrowthDirection === 1) { isZCharging = false; zStage = "falling"; }
    }
});

function setHumanColor(humanGroup, hexColor) {
    if (!humanGroup || !humanGroup.userData || !humanGroup.userData.torso) return;
    humanGroup.userData.torso.material.color.setHex(hexColor);
    humanGroup.userData.leftArm.material.color.setHex(hexColor);
    humanGroup.userData.rightArm.material.color.setHex(hexColor);
    if (humanGroup.userData.avatarTintMaterials) {
        const tint = new THREE.Color(hexColor);
        const restore = hexColor === humanGroup.userData.shirtColor;
        humanGroup.userData.avatarTintMaterials.forEach(({ material, color }) => {
            if (color) {
                material.color.copy(color);
                if (!restore) material.color.multiply(tint);
            }
        });
    }
}

function setPlayerEmissive(hexColor) {
    if (!player.userData.glowMaterials) return;
    player.userData.glowMaterials.forEach((material) => material.emissive.setHex(hexColor));
}

// ==========================================
// 7. לולאת המשחק הראשית
// ==========================================
function animate() {
    requestAnimationFrame(animate);

    const chronoNow = performance.now();
    const frameDelta = Math.min(Math.max((chronoNow - chronoLastFrame) / 1000, 0), 0.05);
    chronoLastFrame = chronoNow;
    const worldScale = updateChronoSlow(chronoNow);
    updateDomain(chronoNow, !isFMenuOpen);
    if (isFMenuOpen) {
        playerAnimation.lastFrame = chronoNow;
        if (typeof renderer !== 'undefined' && typeof scene !== 'undefined' && typeof camera !== 'undefined') renderer.render(scene, camera); 
        return; 
    }

    const currentTimeStamp = Date.now();
    const timeNow = currentTimeStamp * 0.01;
    chronoWorldTime += frameDelta * worldScale * 10;
    const previousPlayerPosition = player.position.clone();
    const dashAtFrameStart = chronoDash;
    if (activeStyle === 'Chrono') {
        updateChronoAim(chronoNow);
        updateChronoMotion(frameDelta, worldScale);
    }

    // ניהול מגן התחמקות
    if (shieldActive && currentTimeStamp > shieldTimer) {
        shieldActive = false;
        shieldAmount = 0;
        shieldUI.style.display = 'none';
    }
    
    if (isPlayerInvulnerable && currentTimeStamp > invulnerabilityTimer && !isShadowDash) {
        isPlayerInvulnerable = false;
        showTemporaryText("INVULNERABILITY ENDED", '#ff4444', 30, 1000);
    }
    
    if (isPlayerInvulnerable && !isShadowDash) {
        let pulse = Math.abs(Math.sin(timeNow * 0.5));
        setPlayerEmissive(pulse > 0.5 ? 0x333333 : 0x000000);
    } else {
        setPlayerEmissive(0x000000);
    }

    if (isAuraActive) {
        if (currentTimeStamp > auraTimer) {
            isAuraActive = false;
            if (auraMesh) { removeAbilityObject(auraMesh); auraMesh = null; }
        } else if (auraMesh) {
            auraMesh.position.copy(player.position);
            auraMesh.position.y += 1.0;
            auraMesh.rotation.z += 0.05;
            auraMesh.scale.setScalar(1 + Math.sin(timeNow * 0.3) * 0.035);
            auraMesh.children[0].rotation.z -= 0.08;
            
            if (currentTimeStamp > auraDamageTick) {
                npcsList.forEach(npc => {
                    if (npc.isAlive && player.position.distanceTo(npc.mesh.position) <= 3.5) {
                        damageNPC(npc, 20);
                        createExplosion(npc.mesh.position, 0xaa00ff, 5, 0.1);
                    }
                });
                auraDamageTick = currentTimeStamp + 1000;
            }
        }
    }

    if (isTriangleMode && activeTriangle) {
        activeTriangle.position.copy(player.position);
        activeTriangle.position.y += 3.0 + (triangleScale * 0.5);
        activeTriangle.rotation.y += 0.1;
    }

    for (let i = flyingTriangles.length - 1; i >= 0; i--) {
        let tri = flyingTriangles[i];
        if (!tri.userData.targetNPC || !tri.userData.targetNPC.isAlive) {
            removeAbilityObject(tri); flyingTriangles.splice(i, 1); continue;
        }
        
        let tPos = tri.userData.targetNPC.mesh.position;
        let dir = new THREE.Vector3().subVectors(tPos, tri.position);
        if (dir.length() > 1.5) {
            dir.normalize(); 
            tri.position.addScaledVector(dir, tri.userData.speed);
            tri.lookAt(tPos);
            tri.rotation.x -= 0.2;
        } else {
            damageNPC(tri.userData.targetNPC, 80);
            createExplosion(tPos, 0xff0055, 20, 0.2);
            removeAbilityObject(tri);
            flyingTriangles.splice(i, 1);
        }
    }

    for (let i = activeArrows.length - 1; i >= 0; i--) {
        let arr = activeArrows[i];
        const previousPosition = arr.position.clone();
        arr.position.addScaledVector(arr.userData.dir, 1.0);
        arr.userData.distanceTravelled += 1.0;
        const hit = firstProjectileHit(previousPosition, arr.position, npcsList, 0.25, npc => !npc.isArrowKnocked);
        if (hit && hit.npc) {
            hit.npc.isArrowKnocked = true;
            hit.npc.knockDir = arr.userData.dir.clone();
            hit.npc.knockStart = hit.npc.mesh.position.clone();
            createExplosion(hit.point, 0x00ffcc, 10, 0.1);
        }
        
        if (hit || arr.userData.distanceTravelled > 100) { removeAbilityObject(arr); activeArrows.splice(i, 1); }
    }

    if (playerKnockback.length() > 0.01) {
        player.position.add(playerKnockback);
        playerKnockback.lerp(new THREE.Vector3(0,0,0), 0.1);
    }

    if (playerBurnTimer > 0) {
        playerBurnTimer -= 0.016;
        if (currentTimeStamp - lastBurnTime >= 1000) {
            lastBurnTime = currentTimeStamp;
            if (!isPlayerInvulnerable) {
                playerHealth -= 5;
                createExplosion(player.position, 0xff4400, 10, 0.15); 
                playerHealthUI.innerText = "PLAYER HEALTH: " + Math.floor(playerHealth);
                if (playerHealth <= 0) deathManager.triggerDeath(player, playerHealthUI, showTemporaryText);
            }
        }
    }

    refreshStyleHud(currentTimeStamp);

    if (isSharinganActive && currentTimeStamp > sharinganTimer) {
        isSharinganActive = false; sharinganOverlay.style.display = 'none';
        hoveringCrows.forEach(c => scene.remove(c));
        hoveringCrows = [];
    }

    hoveringCrows.forEach((crow, index) => {
        let angle = (index / 10) * Math.PI * 2 + (timeNow * 0.2);
        let radius = 2.0;
        crow.position.x = player.position.x + Math.cos(angle) * radius;
        crow.position.z = player.position.z + Math.sin(angle) * radius;
        crow.position.y = player.position.y + 3.0 + Math.sin(timeNow * 0.5 + index) * 0.3;
        crow.lookAt(player.position.x, player.position.y + 5, player.position.z);
    });

    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.position.x += p.userData.vx * worldScale;
        p.position.y += p.userData.vy * worldScale;
        p.position.z += p.userData.vz * worldScale;
        p.userData.life -= worldScale;
        p.material.opacity = Math.min(0.9, p.userData.life / 20);
        p.scale.multiplyScalar(Math.pow(0.98, worldScale));
        if (p.userData.life <= 0) {
            scene.remove(p);
            if (p.geometry) p.geometry.dispose();
            if (p.material) p.material.dispose();
            particles.splice(i, 1);
        }
    }
    for (let i = attackEffects.length - 1; i >= 0; i--) {
        const effect = attackEffects[i];
        effect.material.opacity = Math.max(0, (effect.userData.expires - currentTimeStamp) / 220) * 0.8;
        effect.scale.multiplyScalar(1.02);
        if (currentTimeStamp >= effect.userData.expires) {
            scene.remove(effect);
            effect.geometry.dispose();
            effect.material.dispose();
            attackEffects.splice(i, 1);
        }
    }

    for (let i = activePurpleCircles.length - 1; i >= 0; i--) {
        let pc = activePurpleCircles[i];
        if (pc.stage === "falling") {
            pc.mesh.position.y -= 0.6;
            pc.mesh.rotation.y += 0.08;
            if (pc.mesh.position.y <= 1.05) {
                createExplosion(pc.mesh.position, 0x8a2be2, 30, 0.2);
                if (pc.targetNPC) damageNPC(pc.targetNPC, 100);
                removeAbilityObject(pc.mesh);
                activePurpleCircles.splice(i, 1);
            }
        }
    }

    for (let i = purpleBeams.length - 1; i >= 0; i--) {
        let beam = purpleBeams[i];
        if (currentTimeStamp > beam.userData.expiry) {
            scene.remove(beam);
            if (beam.geometry) beam.geometry.dispose();
            if (beam.material) beam.material.dispose();
            purpleBeams.splice(i, 1);
        }
    }

    for (let i = thrownSwords.length - 1; i >= 0; i--) {
        let sw = thrownSwords[i];
        const previousPosition = sw.position.clone();
        sw.position.addScaledVector(sw.userData.dir, 0.5);
        sw.userData.distanceTravelled += 0.5;
        const hit = firstProjectileHit(previousPosition, sw.position, npcsList, 0.2);
        if (hit && hit.npc) {
            if (hit.point.y > hit.npc.mesh.position.y + 0.8) { damageNPC(hit.npc, 50); showTemporaryText("HEADSHOT!", "#ffaa00", 30, 800); }
            else { damageNPC(hit.npc, 30); }
            createExplosion(hit.point, 0xf3d9a1, 8, 0.08);
        }
        if (hit || sw.userData.distanceTravelled > 40) { releaseWeapon(sw); thrownSwords.splice(i, 1); }
    }

    for (let i = energyBalls.length - 1; i >= 0; i--) {
        let eb = energyBalls[i];
        const previousPosition = eb.position.clone();
        eb.position.addScaledVector(eb.userData.dir, 0.2); 
        eb.rotation.y += 0.1; eb.rotation.x += 0.1;
        eb.children[0].scale.setScalar(1 + Math.sin(timeNow * 0.8) * 0.12);
        const hit = firstProjectileHit(previousPosition, eb.position, npcsList, 0.3);
        if (hit) {
            if (hit.npc) damageNPC(hit.npc, 80);
            createExplosion(hit.point, 0x00ccff, 15, 0.2);
        }
        if (hit || Math.abs(eb.position.x) > worldEdge || Math.abs(eb.position.z) > worldEdge) { removeAbilityObject(eb); energyBalls.splice(i, 1); }
    }

    for (let i = activeCrowsSet.length - 1; i >= 0; i--) {
        let crow = activeCrowsSet[i]; let tPos = crow.userData.target;
        let dir = new THREE.Vector3().subVectors(tPos, crow.position);
        if (dir.length() > 1.0) {
            dir.normalize(); crow.position.addScaledVector(dir, 0.4); crow.lookAt(tPos); 
        } else {
            npcsList.forEach(npc => {
                if (npc.isAlive && crow.position.distanceTo(npc.mesh.position) < 4.0) {
                    damageNPC(npc, 15);
                    createExplosion(npc.mesh.position, 0x000000, 10, 0.1);
                }
            });
            crow.userData.life = 0;
        }
        crow.userData.life--;
        if (crow.userData.life <= 0) { scene.remove(crow); activeCrowsSet.splice(i, 1); }
    }

    if (!isWritingDeathNote && !isShadowDash) {
        player.rotation.y = dashAtFrameStart
            ? Math.atan2(dashAtFrameStart.direction.x, dashAtFrameStart.direction.z)
            : cameraYaw;
    }

    let baseSpeed = keys.ShiftLeft ? 0.24 : 0.12; 
    let currentSpeed = isSharinganActive ? baseSpeed * 1.5 : baseSpeed; 
    if (worldScale < 1) currentSpeed *= 1.25;

    if (isShadowDash) {
        currentSpeed = baseSpeed * 5.0; 
        isPlayerInvulnerable = true;
        invulnerabilityTimer = currentTimeStamp + 500;
        if (shadowMesh) {
            shadowMesh.position.copy(player.position);
            shadowMesh.position.y = currentFloorHeight + 0.1;
        }
        if (currentTimeStamp > shadowDashTimer) {
            isShadowDash = false;
            player.visible = true;
            if (shadowMesh) shadowMesh.visible = false;
            
            let target = getClosestNPC(999);
            if (target) {
                player.position.copy(target.mesh.position);
                let angle = target.mesh.rotation.y;
                player.position.x += Math.sin(angle) * 1.0;
                player.position.z += Math.cos(angle) * 1.0;
                
                // Camera fix applied here: Reset cameraYaw properly so axes don't twist
                cameraYaw = Math.atan2(target.mesh.position.x - player.position.x, target.mesh.position.z - player.position.z);
                player.rotation.set(0, cameraYaw, 0); 
                
                createExplosion(player.position, 0x000000, 20, 0.2);
            }
        }
    }

    if (isRidingBird) {
        player.position.y = currentFloorHeight + 12; 
        if (activeBird) {
            activeBird.position.copy(player.position);
            activeBird.position.y -= 1.5;
            activeBird.rotation.y = cameraYaw;
        }
        
        npcsList.forEach(npc => {
            if (npc.isAlive) {
                let dx = npc.mesh.position.x - player.position.x;
                let dz = npc.mesh.position.z - player.position.z;
                let dist2D = Math.sqrt(dx * dx + dz * dz);
                
                if (dist2D < 3.0 && (!npc.birdHitTime || currentTimeStamp > npc.birdHitTime)) {
                    damageNPC(npc, 30);
                    createExplosion(npc.mesh.position, 0xffaa00, 15, 0.2);
                    npc.birdHitTime = currentTimeStamp + 1000;
                }
            }
        });

        if (currentTimeStamp > birdTimer) {
            isRidingBird = false;
            scene.remove(activeBird); activeBird = null;
        }
    }

    let pMoving = false; let moveVector = new THREE.Vector3(0, 0, 0);

    if (!dashAtFrameStart && !isZCharging && zStage !== "falling" && !isAtomicAttacking && !isWritingDeathNote && deathManager.canAction() && !isRolling) { 
        let camForward = new THREE.Vector3();
        camera.getWorldDirection(camForward);
        camForward.y = 0;
        camForward.normalize();
        
        let camRight = new THREE.Vector3();
        camRight.crossVectors(camForward, new THREE.Vector3(0, 1, 0)).normalize();

        if (keys.KeyW) { moveVector.add(camForward); pMoving = true; } 
        if (keys.KeyS) { moveVector.sub(camForward); pMoving = true; } 
        if (keys.KeyA) { moveVector.sub(camRight); pMoving = true; } 
        if (keys.KeyD) { moveVector.add(camRight); pMoving = true; } 
    }

    if (isRolling) {
        rollTimer += 0.2; player.position.addScaledVector(rollDirection, 0.35); player.rotation.z = Math.sin(rollTimer) * 1.2; 
        if (rollTimer >= Math.PI) { isRolling = false; player.rotation.z = 0; }
    } else if (pMoving) {
        moveVector.normalize(); 
        player.position.addScaledVector(moveVector, currentSpeed); 
    }

    if (player.position.x >= -23 && player.position.x <= -7 && player.position.z >= -23 && player.position.z <= -7) currentFloorHeight = 4.05; else currentFloorHeight = 1.05;
    
    if (keys.Space && isGrounded && !dashAtFrameStart && !isZAttacking && !isAtomicAttacking && !isWritingDeathNote && !isRolling && !isShadowDash && !isRidingBird && deathManager.canAction()) { 
        velocityY = jumpForce; isGrounded = false; 
    }
    
    if (!isZAttacking && !isShadowDash && !isRidingBird) {
        let wasGrounded = isGrounded;
        velocityY += gravity; player.position.y += velocityY;
        if (player.position.y <= currentFloorHeight) { 
            player.position.y = currentFloorHeight; velocityY = 0; isGrounded = true; 
            if (!wasGrounded) landedTimer = currentTimeStamp + 400; 
        }
    }

    player.position.x = THREE.MathUtils.clamp(player.position.x, -worldEdge, worldEdge);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -worldEdge, worldEdge);
    if (collidesWithWorld(player.position)) {
        const nextX = player.position.x;
        player.position.x = previousPlayerPosition.x;
        if (collidesWithWorld(player.position)) {
            player.position.x = nextX;
            player.position.z = previousPlayerPosition.z;
            if (collidesWithWorld(player.position)) player.position.x = previousPlayerPosition.x;
        }
    }
    if (domain && !domainContains(player.position)) {
        player.position.x = previousPlayerPosition.x;
        player.position.z = previousPlayerPosition.z;
    }

    if (isPunching) {
        punchTimer += 0.35;
        if (punchTimer >= Math.PI) isPunching = false;
    }

    if (isZAttacking) {
        if (zStage === "charging") {
            player.position.y = THREE.MathUtils.lerp(player.position.y, targetHeight, 0.08);
            if (purpleCube) {
                purpleCube.position.copy(player.position).y += 3.5;
                if (cubeGrowthDirection === 1) {
                    if (is1Pressed) { cubeScale += 0.04; if (cubeScale >= 6.0) { cubeScale = 6.0; cubeGrowthDirection = -1; } }
                } else if (cubeGrowthDirection === -1) {
                    cubeScale -= 0.04; if (cubeScale <= 0.5) { cubeScale = 0.5; isZCharging = false; zStage = "falling"; }
                }
                purpleCube.scale.set(cubeScale, cubeScale, cubeScale); purpleCube.rotation.y += 0.02; purpleCube.rotation.x += 0.01;
            }
        } else if (zStage === "falling") {
            if (purpleCube) {
                purpleCube.position.y -= 0.4;
                if (purpleCube.position.y <= 1.05) {
                    npcsList.forEach(npcObj => {
                        if (npcObj.isAlive && !npcObj.isHavingHeartAttack) {
                            if (purpleCube.position.distanceTo(npcObj.mesh.position) < cubeScale * 2.5) damageNPC(npcObj, 100);
                        }
                    });
                    scene.remove(purpleCube); if (purpleCube.geometry) purpleCube.geometry.dispose(); if (purpleCube.material) purpleCube.material.dispose(); purpleCube = null; zStage = "landing"; startCooldown('DestructiveShapes', 1);
                }
            }
        } else if (zStage === "landing") {
            player.position.y = THREE.MathUtils.lerp(player.position.y, currentFloorHeight, 0.1);
            if (player.position.y <= currentFloorHeight + 0.1) {
                player.position.y = currentFloorHeight;
                isZAttacking = false;
                zStage = "none";
            }
        }
    }

    playerAnimation.update(
        !!dashAtFrameStart || (pMoving && !isRolling && moveVector.lengthSq() > 0),
        isGrounded || isRidingBird || isShadowDash,
        !!dashAtFrameStart || keys.ShiftLeft,
        isPunching ? { type: playerAttackType, progress: punchTimer } : null,
        isZAttacking
    );
    clones.forEach((clone, idx) => {
        const offsetSign = idx === 0 ? 1 : -1; const sideOffset = new THREE.Vector3(offsetSign * 1.8, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraYaw);
        clone.position.lerp(new THREE.Vector3().copy(player.position).add(sideOffset), 0.1); clone.rotation.y = player.rotation.y;
        clone.userData.leftLeg.rotation.x = player.userData.leftLeg.rotation.x; clone.userData.rightLeg.rotation.x = player.userData.rightLeg.rotation.x;
        clone.userData.leftArm.rotation.x = player.userData.leftArm.rotation.x; clone.userData.rightArm.rotation.x = player.userData.rightArm.rotation.x;
    });

    if (isAtomicAttacking && isLaserExpanding) {
        laserRadius += 2.0; const currentOrigin = atomicLaserRing ? atomicLaserRing.position : atomicDome.position;
        if (atomicLaserRing) { atomicLaserRing.scale.set(laserRadius, 1, laserRadius); atomicLaserRing.material.opacity -= 0.01; }
        if (atomicDome) { atomicDome.scale.set(laserRadius, laserRadius, laserRadius); atomicDome.material.opacity -= 0.006; }
        npcsList.forEach(npcObj => {
            if (npcObj.isAlive && !npcObj.isHavingHeartAttack) {
                if (currentOrigin.distanceTo(npcObj.mesh.position) <= laserRadius + 2.0) triggerNPCDeath(npcObj);
            }
        });
    }

    const domainNpcPositions = domain
        ? npcsList.filter(npc => npc.isAlive && domainContains(npc.mesh.position))
            .map(npc => ({ npc, position: npc.mesh.position.clone() }))
        : [];
    if (!isAtomicAttacking) {
        npcsList.forEach(npcObj => {
            if (!npcObj.isAlive) return;
            if (isChronoFrozen(npcObj, chronoNow) || (chronoThrow && chronoThrow.npc === npcObj)) return;

            if (npcObj.isArrowKnocked) {
                const previousPosition = npcObj.mesh.position.clone();
                npcObj.mesh.position.addScaledVector(npcObj.knockDir, 1.5 * worldScale); 
                
                let isAtEdgeX = npcObj.mesh.position.x >= worldEdge || npcObj.mesh.position.x <= -worldEdge;
                let isAtEdgeZ = npcObj.mesh.position.z >= worldEdge || npcObj.mesh.position.z <= -worldEdge;
                const hitObstacle = collidesWithWorld(npcObj.mesh.position);
                
                if (isAtEdgeX || isAtEdgeZ || hitObstacle) {
                    if (hitObstacle) npcObj.mesh.position.copy(previousPosition);
                    npcObj.mesh.position.x = THREE.MathUtils.clamp(npcObj.mesh.position.x, -worldEdge, worldEdge);
                    npcObj.mesh.position.z = THREE.MathUtils.clamp(npcObj.mesh.position.z, -worldEdge, worldEdge);
                    npcObj.isArrowKnocked = false;
                    
                    let travelDist = npcObj.mesh.position.distanceTo(npcObj.knockStart);
                    let finalDmg = 5;
                    
                    if ((isAtEdgeX || isAtEdgeZ) && travelDist >= worldEdge * 2 - 4) { 
                        finalDmg = 9999; 
                        showTemporaryText("EDGE TO EDGE! INSTA-KILL!", "#ff0000", 50, 1500); 
                    } else {
                        finalDmg = Math.max(5, Math.floor(travelDist * 1.5)); 
                    }
                    
                    createExplosion(npcObj.mesh.position, 0x00ffcc, 20, 0.2);
                    damageNPC(npcObj, finalDmg);
                }
                return; 
            }

            if (npcObj.freezeTimer > 0) {
                npcObj.freezeTimer -= 0.016 * worldScale;
                if (npcObj.freezeTimer <= 0) setHumanColor(npcObj.mesh, npcObj.mesh.userData.shirtColor); 
                return; 
            }

            if (npcObj.type === 'bandit') {
                if (player.position.distanceTo(npcObj.mesh.position) < 12.0) {
                    npcObj.isAggressive = true;
                }
            }

            if (!npcObj.isFlyingUp && npcObj.mesh.position.y > 1.05) {
                npcObj.mesh.position.y -= 0.5 * worldScale; 
                if (npcObj.mesh.position.y <= 1.05) npcObj.mesh.position.y = 1.05;
            }

            if (npcObj.nerfTimer > 0) npcObj.nerfTimer -= 0.016 * worldScale;

            if (npcObj.isFlyingUp) {
                npcObj.flyTimer += 0.05 * worldScale; npcObj.mesh.position.y += Math.sin(npcObj.flyTimer) * 1.5 * worldScale; 
                if (npcObj.mesh.position.y > 18) npcObj.isFlyingUp = false; 
                return;
            } else if (!npcObj.isFlyingUp && npcObj.mesh.position.y > 1.05) {
                npcObj.mesh.position.y -= 0.5 * worldScale; 
                if (npcObj.mesh.position.y <= 1.05) {
                    npcObj.mesh.position.y = 1.05;
                    npcObj.dragonCrackActive = false;
                    if (Math.random() < 0.99) { createExplosion(npcObj.mesh.position, 0xff0000, 30, 0.3); triggerNPCDeath(npcObj); }
                }
                return;
            }

            if (npcObj.isHavingHeartAttack) {
                npcObj.heartAttackTimer += 0.03 * worldScale; npcObj.mesh.userData.leftArm.rotation.x = -1.4; npcObj.mesh.userData.leftArm.rotation.z = 0.5; setHumanColor(npcObj.mesh, 0x4a1d96);
                if (npcObj.mesh.rotation.z < Math.PI / 2) { npcObj.mesh.rotation.z += 0.04 * worldScale; npcObj.mesh.position.y = THREE.MathUtils.lerp(npcObj.mesh.position.y, 0.4, 1 - Math.pow(0.9, worldScale)); }
                if (npcObj.heartAttackTimer >= 2.0) triggerNPCDeath(npcObj);
            } 
            else if (npcObj.isAggressive) {
                const previousPosition = npcObj.mesh.position.clone();
                const dirToPlayer = new THREE.Vector3().subVectors(player.position, npcObj.mesh.position);
                dirToPlayer.y = 0; const distToPlayer = dirToPlayer.length(); dirToPlayer.normalize();

                let currentNpcSpeed = (npcObj.nerfTimer > 0 ? npcObj.speed * 0.4 : npcObj.speed * 1.3) * worldScale;
                npcObj.mesh.position.addScaledVector(dirToPlayer, currentNpcSpeed);
                turnNpcToward(npcObj, Math.atan2(dirToPlayer.x, dirToPlayer.z), worldScale);
                if (collidesWithWorld(npcObj.mesh.position)) {
                    npcObj.mesh.position.copy(previousPosition);
                    npcObj.mesh.position.x += dirToPlayer.z * currentNpcSpeed;
                    npcObj.mesh.position.z -= dirToPlayer.x * currentNpcSpeed;
                    if (collidesWithWorld(npcObj.mesh.position)) npcObj.mesh.position.copy(previousPosition);
                }
                npcObj.mesh.userData.leftLeg.rotation.x = Math.sin(chronoWorldTime * 2) * 0.5; npcObj.mesh.userData.rightLeg.rotation.x = -Math.sin(chronoWorldTime * 2) * 0.5;

                if (npcObj.punchCooldown > 0) npcObj.punchCooldown -= 0.016 * worldScale;

                if (distToPlayer < 2.0 && npcObj.punchCooldown <= 0 && !npcObj.isPunching) {
                    npcObj.isPunching = true; npcObj.punchAnimTimer = 0; npcObj.punchCooldown = 1.5; 
                    npcObj.attackVariant = ((npcObj.attackVariant === undefined ? -1 : npcObj.attackVariant) + 1) % 3;
                }

                if (npcObj.isPunching) {
                    npcObj.punchAnimTimer += 0.2 * worldScale; npcObj.mesh.userData.rightArm.rotation.x = -Math.sin(npcObj.punchAnimTimer) * 1.2;
                    if (npcObj.punchAnimTimer >= Math.PI) {
                        npcObj.isPunching = false; npcObj.mesh.userData.rightArm.rotation.x = 0;
                        if (isMeleeHit(npcObj.mesh, player, 2.5)) {
                            if (isSharinganActive || isRolling || isShadowDash || isRidingBird) {
                                if (!isShadowDash && !isRidingBird) {
                                    showTemporaryText("DODGED!", "#00ffff", 30, 800);
                                    if (isRolling && !shieldActive) {
                                        consecutiveDodges++;
                                        if (consecutiveDodges >= 3) {
                                            activateDodgeShield();
                                            consecutiveDodges = 0;
                                        }
                                    }
                                }
                            } else {
                                consecutiveDodges = 0; 
                                lastCombatTime = Date.now();
                                let rawDamage = 0;
                                
                                if (npcObj.type === 'bandit') {
                                    npcObj.attackCount++;
                                    npcObj.hitsOnPlayer++;
                                    
                                    if (npcObj.attackCount % 3 === 0) {
                                        let kbDir = new THREE.Vector3().subVectors(player.position, npcObj.mesh.position).normalize();
                                        kbDir.y = 0.5; 
                                        playerKnockback.copy(kbDir).multiplyScalar(1.5);
                                        showTemporaryText("KNOCKED BACK!", '#ff8800', 40, 1000);
                                        rawDamage = 5;
                                    } else {
                                        rawDamage = 15;
                                    }

                                    if (npcObj.hitsOnPlayer >= 7) {
                                        npcObj.hitsOnPlayer = 0;
                                        playerBurnTimer = 4.0;
                                        showTemporaryText("BURNED!", '#ff4400', 50, 1500);
                                    } else if (npcObj.attackCount % 3 !== 0) {
                                        showTemporaryText("Hit by Bandit!", '#ff4444', 20, 500);
                                    }

                                } else {
                                    let isBlackFlash = Math.random() < 0.20; 
                                    let baseDamage = 10;
                                    if (npcObj.nerfTimer > 0) baseDamage = 3; 

                                    if (isBlackFlash) {
                                        rawDamage = baseDamage * 2.5; 
                                        createExplosion(player.position, 0x000000, 30, 0.25); showTemporaryText("BLACK FLASH!", '#ff0055', 45, 1200);
                                    } else {
                                        rawDamage = baseDamage; showTemporaryText("Hit by NPC!", '#ffffff', 20, 500);
                                    }
                                }

                                if (!isPlayerInvulnerable) {
                                    if (shieldActive) {
                                        shieldAmount -= rawDamage;
                                        if (shieldAmount <= 0) {
                                            rawDamage = Math.abs(shieldAmount);
                                            shieldActive = false;
                                            shieldAmount = 0;
                                            shieldUI.style.display = 'none';
                                        } else {
                                            rawDamage = 0;
                                            shieldUI.innerText = "SHIELD: " + Math.floor(shieldAmount);
                                        }
                                    }

                                    playerHealth -= rawDamage;
                                    if (rawDamage > 0) playerAnimation.hitAt = performance.now();
                                    playerHealthUI.innerText = "PLAYER HEALTH: " + Math.floor(playerHealth); 
                                    if (playerHealth <= 0) deathManager.triggerDeath(player, playerHealthUI, showTemporaryText);
                                }
                            }
                        }
                    }
                }
            } else {
                const previousPosition = npcObj.mesh.position.clone();
                npcObj.changeDirTimer -= worldScale;
                if (npcObj.changeDirTimer <= 0) {
                    const angle = Math.random() * Math.PI * 2; npcObj.moveDir.set(Math.sin(angle), 0, Math.cos(angle)).normalize(); npcObj.changeDirTimer = 100 + Math.random() * 120;
                }
                npcObj.mesh.position.addScaledVector(npcObj.moveDir, npcObj.speed * worldScale);
                turnNpcToward(npcObj, Math.atan2(npcObj.moveDir.x, npcObj.moveDir.z), worldScale);
                npcObj.mesh.userData.leftLeg.rotation.x = Math.sin(chronoWorldTime * 1.5) * 0.4; npcObj.mesh.userData.rightLeg.rotation.x = -Math.sin(chronoWorldTime * 1.5) * 0.4;
                if (collidesWithWorld(npcObj.mesh.position)) {
                    npcObj.mesh.position.copy(previousPosition);
                    npcObj.moveDir.negate();
                }
                if (npcObj.mesh.position.x > worldEdge - 1 || npcObj.mesh.position.x < -worldEdge + 1) npcObj.moveDir.x *= -1;
                if (npcObj.mesh.position.z > worldEdge - 1 || npcObj.mesh.position.z < -worldEdge + 1) npcObj.moveDir.z *= -1;
            }
        });
    }
    domainNpcPositions.forEach(entry => {
        if (domain && entry.npc.isAlive && !domainContains(entry.npc.mesh.position)) {
            entry.npc.mesh.position.x = entry.position.x;
            entry.npc.mesh.position.z = entry.position.z;
        }
    });

    const npcAnimationTime = performance.now();
    npcsList.forEach(npc => {
        if (npc.isAlive) updateNpcAvatar(npc, npcAnimationTime, worldScale);
    });

    // Cows targeting enemies implementation fixed
    for (let i = activeCows.length - 1; i >= 0; i--) {
        let cowData = activeCows[i];
        let lowestHp = 9999; 
        let target = null;
        
        npcsList.forEach(n => { 
            if (n.isAlive && n.health < lowestHp) { 
                lowestHp = n.health; 
                target = n; 
            } 
        });
        
        if (target) {
            let dir = new THREE.Vector3().subVectors(target.mesh.position, cowData.mesh.position);
            dir.y = 0; 
            let dist = dir.length(); 
            dir.normalize();
            
            cowData.mesh.position.addScaledVector(dir, cowData.speed);
            cowData.mesh.rotation.y = Math.atan2(dir.x, dir.z);
            
            if (dist < 2.5 && currentTimeStamp > cowData.nextAttack) {
                damageNPC(target, 20);
                createExplosion(target.mesh.position, 0xffffff, 10, 0.1);
                cowData.nextAttack = currentTimeStamp + 1000;
            }
        }
        
        if (currentTimeStamp > cowData.lifeTimer) {
            scene.remove(cowData.mesh); 
            activeCows.splice(i, 1);
        }
    }

    for (let i = activeDogs.length - 1; i >= 0; i--) {
        let dog = activeDogs[i];
        let lowestHp = 9999; let target = null;
        npcsList.forEach(n => { if (n.isAlive && n.health < lowestHp) { lowestHp = n.health; target = n; } });
        
        if (target) {
            let dir = new THREE.Vector3().subVectors(target.mesh.position, dog.mesh.position);
            dir.y = 0; let dist = dir.length(); dir.normalize();
            dog.mesh.position.addScaledVector(dir, dog.speed);
            dog.mesh.rotation.y = Math.atan2(dir.x, dir.z);
            if (dist < 1.5 && currentTimeStamp > dog.nextAttack) {
                damageNPC(target, 15);
                createExplosion(target.mesh.position, 0x5c4033, 5, 0.1);
                dog.nextAttack = currentTimeStamp + 1000;
            }
        }
        if (currentTimeStamp > dog.lifeTimer) {
            scene.remove(dog.mesh); activeDogs.splice(i, 1);
        }
    }

    if (activeWhiteMonster) {
        if (currentTimeStamp > whiteMonsterTimer || whiteMonsterHealth <= 0) {
            scene.remove(activeWhiteMonster); 
            createExplosion(activeWhiteMonster.position, 0xffffff, 30, 0.3);
            activeWhiteMonster = null;
        } else {
            let target = lastAttackedNPC && lastAttackedNPC.isAlive ? lastAttackedNPC : getClosestNPC(50);
            if (target) {
                let dir = new THREE.Vector3().subVectors(target.mesh.position, activeWhiteMonster.position);
                dir.y = 0; let dist = dir.length(); dir.normalize();
                activeWhiteMonster.position.addScaledVector(dir, 0.08);
                activeWhiteMonster.rotation.y = Math.atan2(dir.x, dir.z);
                
                if (dist < 4.0 && currentTimeStamp > activeWhiteMonster.userData.nextAttack) {
                    damageNPC(target, 20);
                    activeWhiteMonster.userData.nextAttack = currentTimeStamp + 1000;
                }
                
                if (currentTimeStamp > monsterRockTimer) {
                    monsterRockTimer = currentTimeStamp + 10000;
                    spawnMonsterRock(activeWhiteMonster.position, target);
                }
            }
        }
    }

    for (let i = monsterRocks.length - 1; i >= 0; i--) {
        let r = monsterRocks[i];
        if (!r.target || !r.target.isAlive || currentTimeStamp > r.expire) {
            scene.remove(r.mesh); monsterRocks.splice(i, 1); continue;
        }
        let dir = new THREE.Vector3().subVectors(r.target.mesh.position, r.mesh.position);
        let dist = dir.length(); dir.normalize();
        r.mesh.position.addScaledVector(dir, 0.4);
        if (dist < 1.5) {
            damageNPC(r.target, 30);
            createExplosion(r.target.mesh.position, 0x666666, 15, 0.1);
            scene.remove(r.mesh); monsterRocks.splice(i, 1);
        }
    }
    
    // CAMERA UPDATE LOGIC
    const cameraTargetY = player.position.y + playerFeetOffset + playerAvatarHeight / 2;
    camera.position.x = player.position.x - Math.sin(cameraYaw) * currentCameraRadius * Math.cos(cameraPitch);
    camera.position.y = cameraTargetY + Math.sin(cameraPitch) * currentCameraRadius;
    camera.position.z = player.position.z - Math.cos(cameraYaw) * currentCameraRadius * Math.cos(cameraPitch);
    camera.lookAt(player.position.x, cameraTargetY, player.position.z);

    renderer.render(scene, camera);
}

loadNpcAvatarTemplate();
loadWeaponAssets();
animate();