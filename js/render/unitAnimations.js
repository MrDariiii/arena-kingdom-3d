// Prozedurale Animationen: Laufen, Angreifen, Flügelschlag, Galopp, Spawn-Puls
export function animateUnit(group, view, time) {
  const rig = group.userData.rig;
  if (!rig) return;
  const t = time;
  const moving = view.state === "move";
  const attacking = view.state === "attack";
  const phase = t * (view.slow ? 5.5 : 9) + (view.uid % 7);

  switch (rig.animType) {
    case "humanoid": {
      const swing = moving ? Math.sin(phase) * 0.65 : 0;
      if (rig.lLeg) { rig.lLeg.rotation.x = swing; rig.rLeg.rotation.x = -swing; }
      rig.lArm.rotation.x = attacking ? 0.3 : -swing * 0.55;
      if (attacking) {
        rig.rArm.rotation.x = -1.7 + Math.sin(t * 11 + (view.uid % 5)) * 0.85;
      } else {
        rig.rArm.rotation.x = swing * 0.55;
      }
      if (rig.robe && moving) rig.robe.rotation.z = Math.sin(phase) * 0.06;
      // Leichtes Wippen
      group.children.forEach(() => {});
      group.position.y += 0; // Basis-Y wird von unitsView gesetzt
      break;
    }
    case "giant": {
      const swing = moving ? Math.sin(phase * 0.55) * 0.45 : 0;
      rig.lLeg.rotation.x = swing; rig.rLeg.rotation.x = -swing;
      if (attacking) {
        const a = Math.sin(t * 7 + (view.uid % 5));
        rig.rArm.rotation.x = -1.4 + a * 0.9;
        rig.lArm.rotation.x = -1.4 - a * 0.9;
      } else {
        rig.lArm.rotation.x = -swing * 0.5;
        rig.rArm.rotation.x = swing * 0.5;
      }
      break;
    }
    case "dragon": {
      const flap = Math.sin(t * rig.flap + (view.uid % 9)) * 0.55;
      rig.rWing.rotation.z = -0.25 - flap;
      rig.lWing.rotation.z = 0.25 + flap;
      break;
    }
    case "horse": {
      const gallop = moving ? Math.sin(phase * 1.2) * 0.7 : 0;
      rig.horseLegs[0].rotation.x = gallop;
      rig.horseLegs[1].rotation.x = -gallop;
      rig.horseLegs[2].rotation.x = -gallop;
      rig.horseLegs[3].rotation.x = gallop;
      if (attacking) rig.rArm.rotation.x = -0.2 + Math.sin(t * 10) * 0.5;
      else rig.rArm.rotation.x = -0.4;
      break;
    }
  }

  // Spawn-Puls
  if (view.deploy) {
    const s = 0.8 + Math.sin(t * 14) * 0.06;
    group.scale.set(s, s, s);
  } else if (group.scale.x !== 1 && !group.userData.dying) {
    group.scale.set(1, 1, 1);
  }
}
