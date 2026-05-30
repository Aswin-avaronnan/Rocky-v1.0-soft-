"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface MascotCanvasProps {
  state: "idle" | "thinking" | "talking";
  emotion: string;
  scale?: number;
  speed?: number; // Roaming/animation speed multiplier
}

export default function MascotCanvas({
  state = "idle",
  emotion = "[curious-ping]",
  scale = 1.0,
  speed = 1.0,
}: MascotCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef(state);
  const emotionRef = useRef(emotion);
  const speedRef = useRef(speed);

  // Sync refs to avoid re-triggering useEffect
  useEffect(() => {
    stateRef.current = state;
    emotionRef.current = emotion;
    speedRef.current = speed;
  }, [state, emotion, speed]);

  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth || 300;
    const height = containerRef.current.clientHeight || 300;

    // ── 1. Setup Scene, Camera, Renderer ────────────────────────────────────
    const scene = new THREE.Scene();
    
    // Transparent background so Rocky can float over any content
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2, 7);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    containerRef.current.appendChild(renderer.domElement);

    // ── 2. Lights ─────────────────────────────────────────────────────────────
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);

    // Dynamic inner core glow light
    const coreLight = new THREE.PointLight(0x10b981, 2.5, 6);
    coreLight.position.set(0, 0, 0);
    scene.add(coreLight);

    // ── 3. Procedural Rocky Texture ──────────────────────────────────────────
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Charcoal/brownish stone base
      ctx.fillStyle = "#2c2a29";
      ctx.fillRect(0, 0, 512, 512);

      // Dark fissures/veins
      ctx.strokeStyle = "#1b1a19";
      ctx.lineWidth = 2;
      for (let i = 0; i < 30; i++) {
        ctx.beginPath();
        ctx.moveTo(Math.random() * 512, Math.random() * 512);
        ctx.bezierCurveTo(
          Math.random() * 512, Math.random() * 512,
          Math.random() * 512, Math.random() * 512,
          Math.random() * 512, Math.random() * 512
        );
        ctx.stroke();
      }

      // Copper-green Eridian blood splotches
      ctx.fillStyle = "#10b981"; // Emerald green
      for (let i = 0; i < 12; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const r = Math.random() * 25 + 10;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        
        // Add brighter center glow to green spot
        ctx.fillStyle = "#34d399";
        ctx.beginPath();
        ctx.arc(x, y, r * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#10b981"; // Restore splotch color
      }

      // Surface noise particles
      for (let i = 0; i < 30000; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.12)";
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    const rockTexture = new THREE.CanvasTexture(canvas);
    
    // Stone material settings
    const rockyMaterial = new THREE.MeshStandardMaterial({
      map: rockTexture,
      bumpMap: rockTexture,
      bumpScale: 0.12,
      roughness: 0.85,
      metalness: 0.1,
    });

    // ── 4. Build Rocky's 5-Fold Body & Limbs ──────────────────────────────────
    const rockyGroup = new THREE.Group();
    scene.add(rockyGroup);

    // Central pentagonal stone body (Dodecahedron perfectly mimics pentagonal symmetry)
    const bodyGeometry = new THREE.DodecahedronGeometry(0.9, 1);
    const bodyMesh = new THREE.Mesh(bodyGeometry, rockyMaterial);
    rockyGroup.add(bodyMesh);

    // Glowing core representation inside body (semi-transparent sphere)
    const coreGeom = new THREE.SphereGeometry(0.3, 16, 16);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.75,
    });
    const coreMesh = new THREE.Mesh(coreGeom, coreMat);
    bodyMesh.add(coreMesh);

    // Define 5 segmented limbs spaced 72 degrees apart (radial symmetry)
    const limbs: THREE.Group[] = [];
    const jointGeom = new THREE.SphereGeometry(0.12, 12, 12);
    const segmentGeom = new THREE.CylinderGeometry(0.08, 0.06, 0.75, 8);
    segmentGeom.translate(0, 0.375, 0); // Shift origin to base pivot

    for (let i = 0; i < 5; i++) {
      // Limb base group (governs radial angle around Y)
      const limbPivot = new THREE.Group();
      limbPivot.rotation.y = (i * Math.PI * 2) / 5;
      bodyMesh.add(limbPivot);
      limbs.push(limbPivot);

      // Node 1 (Shoulder) - extending outward horizontally
      const shoulder = new THREE.Group();
      shoulder.position.set(0, 0, 0.75); // Place on surface of core body
      limbPivot.add(shoulder);

      const shoulderJoint = new THREE.Mesh(jointGeom, rockyMaterial);
      shoulder.add(shoulderJoint);

      const upperArm = new THREE.Mesh(segmentGeom, rockyMaterial);
      upperArm.rotation.x = Math.PI / 2.5; // Rotate outward
      shoulder.add(upperArm);

      // Node 2 (Elbow/Knee)
      const elbow = new THREE.Group();
      elbow.position.set(0, 0.65, 0.35); // Relative positioning along segment
      shoulder.add(elbow);

      const elbowJoint = new THREE.Mesh(jointGeom, rockyMaterial);
      elbow.add(elbowJoint);

      const lowerArm = new THREE.Mesh(segmentGeom, rockyMaterial);
      lowerArm.rotation.x = -Math.PI / 3; // Fold downwards
      elbow.add(lowerArm);

      // Node 3 (Claw/Tip)
      const claw = new THREE.Group();
      claw.position.set(0, 0.55, -0.3);
      elbow.add(claw);

      const clawJoint = new THREE.Mesh(jointGeom, coreMat); // Claw tip glows color of core
      claw.add(clawJoint);
      
      // Store references directly in the group object for animation ease
      limbPivot.userData = { shoulder, elbow, claw, upperArm, lowerArm };
    }

    // ── 5. Color Mapping Helper for Emotions ─────────────────────────────────
    function getEmotionColor(emo: string): number {
      const e = emo.trim().toLowerCase();
      if (e.includes("happy-trill")) return 0x10b981;    // Bright Green
      if (e.includes("excited-shriek")) return 0xfbbf24; // Sunny Gold / Amber
      if (e.includes("confused-chord")) return 0xf97316; // Orange
      if (e.includes("sad-low")) return 0x2563eb;        // Deep Sapphire Blue
      if (e.includes("thinking-hum")) return 0x6366f1;    // Indigo / Violet
      if (e.includes("curious-ping")) return 0xa3e635;    // Lime green
      if (e.includes("danger-alarm")) return 0xef4444;    // Bright flashing red
      if (e.includes("love-chord")) return 0xec4899;      // Deep Rose Pink
      return 0x10b981; // Default Green
    }

    // ── 6. Animation Loop ────────────────────────────────────────────────────
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const time = clock.getElapsedTime();
      const currentSpeed = speedRef.current;
      
      const s = stateRef.current;
      const emo = emotionRef.current;
      const themeColor = new THREE.Color(getEmotionColor(emo));

      // ── Smooth Color Transition for Glow Core ──────────────────────────────
      coreMat.color.lerp(themeColor, 0.05);
      coreLight.color.lerp(themeColor, 0.05);

      // Scale multiplier animation
      const baseScale = scale;
      rockyGroup.scale.set(baseScale, baseScale, baseScale);

      // ── Physical Behavior State Machine ────────────────────────────────────
      
      // Reset position/vibration
      rockyGroup.position.set(0, 0, 0);

      if (s === "thinking") {
        // High frequency vibration and core pulse
        const vibr = Math.sin(time * 65) * 0.025;
        rockyGroup.position.set(vibr, vibr, 0);
        
        coreLight.intensity = 3.5 + Math.sin(time * 30) * 1.5;
        
        // Limbs retract/tense up
        limbs.forEach((limb, idx) => {
          const { shoulder, elbow } = limb.userData;
          shoulder.rotation.x = Math.sin(time * 25 + idx) * 0.05;
          elbow.rotation.x = -Math.PI / 4 + Math.sin(time * 25 + idx) * 0.05;
        });

      } else if (s === "talking" || emo !== "") {
        // Core light pulses according to speech
        coreLight.intensity = 2.0 + Math.sin(time * 12) * 1.0;

        const tag = emo.trim().toLowerCase();
        
        limbs.forEach((limb, idx) => {
          const { shoulder, elbow } = limb.userData;
          
          if (tag.includes("happy-trill")) {
            // High wave waving arms joyfully
            shoulder.rotation.x = Math.sin(time * 8 * currentSpeed + idx) * 0.35 + 0.1;
            elbow.rotation.x = -Math.PI / 5 + Math.cos(time * 8 * currentSpeed + idx) * 0.2;
            
          } else if (tag.includes("excited-shriek")) {
            // Limbs extended straight outwards
            shoulder.rotation.x = 0.5 + Math.sin(time * 15 * currentSpeed) * 0.15;
            elbow.rotation.x = 0.1 + Math.cos(time * 15 * currentSpeed) * 0.1;
            
          } else if (tag.includes("confused-chord")) {
            // Tilt limbs asymmetrically
            shoulder.rotation.x = Math.sin(time * 2 + idx) * 0.15 - (idx % 2 === 0 ? 0.2 : -0.2);
            elbow.rotation.x = -Math.PI / 3 + Math.cos(time * 1.5 + idx) * 0.1;
            
          } else if (tag.includes("sad-low")) {
            // Sinks low, limbs droop down
            rockyGroup.position.y = -0.2 + Math.sin(time * 0.8) * 0.05;
            shoulder.rotation.x = -0.3 + Math.sin(time * 1.5) * 0.05;
            elbow.rotation.x = -Math.PI / 2 + Math.cos(time * 1.5) * 0.05;
            
          } else if (tag.includes("danger-alarm")) {
            // Sharp rapid expansion/retraction
            const dangerPulse = Math.sin(time * 20 * currentSpeed) * 0.4;
            shoulder.rotation.x = 0.4 + dangerPulse;
            elbow.rotation.x = -Math.PI / 4 - dangerPulse;
            coreLight.intensity = Math.sin(time * 25) > 0 ? 5.0 : 0.2; // Strobing flash
            
          } else if (tag.includes("love-chord")) {
            // Smooth slow sweeping dance
            const wave = Math.sin(time * 2.2 * currentSpeed + idx * (Math.PI / 2.5));
            shoulder.rotation.x = 0.1 + wave * 0.25;
            elbow.rotation.x = -Math.PI / 4 + wave * 0.15;
            shoulder.rotation.z = Math.cos(time * 2.2 * currentSpeed + idx) * 0.15;
            
          } else {
            // Default active talking
            shoulder.rotation.x = Math.sin(time * 4 * currentSpeed + idx) * 0.2;
            elbow.rotation.x = -Math.PI / 3.5 + Math.cos(time * 4 * currentSpeed + idx) * 0.15;
          }
        });

      } else {
        // ── Idle/Gentle Breathing State ──────────────────────────────────────
        coreLight.intensity = 1.6 + Math.sin(time * 2.5) * 0.4;
        
        // Gentle rotational drift
        bodyMesh.rotation.y = time * 0.08 * currentSpeed;
        bodyMesh.rotation.z = Math.sin(time * 0.5) * 0.05;
        bodyMesh.position.y = Math.sin(time * 1.8) * 0.06;

        limbs.forEach((limb, idx) => {
          const { shoulder, elbow } = limb.userData;
          // Soft wave-like wiggles for each arm
          shoulder.rotation.x = Math.sin(time * 1.8 * currentSpeed + idx * 1.2) * 0.08;
          elbow.rotation.x = -Math.PI / 3 + Math.cos(time * 1.5 * currentSpeed + idx * 1.2) * 0.05;
          shoulder.rotation.z = 0;
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    // ── 7. Handle Resize ─────────────────────────────────────────────────────
    const handleResize = () => {
      if (!containerRef.current || !renderer || !camera) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("resize", handleResize);

    // ── 8. Cleanup ───────────────────────────────────────────────────────────
    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
      
      // Dispose WebGL contexts
      renderer.dispose();
      bodyGeometry.dispose();
      coreGeom.dispose();
      jointGeom.dispose();
      segmentGeom.dispose();
      rockyMaterial.dispose();
      rockTexture.dispose();
      coreMat.dispose();

      if (containerRef.current && renderer.domElement) {
        // eslint-disable-next-line react-hooks/exhaustive-deps
        containerRef.current.removeChild(renderer.domElement);
      }
    };
  }, [scale]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none", // Allows drag events to trigger on parent containers
      }}
    />
  );
}
