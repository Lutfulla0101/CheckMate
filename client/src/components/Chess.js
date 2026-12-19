import React, { useState, useMemo, useEffect, useRef } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { Chess } from "chess.js";
import { io } from "socket.io-client";
import { useApp } from "../context/AppContext";
import { getBestMove } from "../utils/chessAI";

// 1. Yog'och teksturasini kodda generatsiya qilish
function createWoodTexture(baseColor, grainColor) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = grainColor;
  for (let i = 0; i < 45; i++) {
    ctx.globalAlpha = 0.08 + Math.random() * 0.12;
    ctx.lineWidth = 1 + Math.random() * 3;
    ctx.beginPath();
    const y = Math.random() * 256;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      85,
      y + (Math.random() - 0.5) * 14,
      170,
      y + (Math.random() - 0.5) * 14,
      256,
      y
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// 2. Silliq Staunton profillari (SplineCurve bilan yumshoq egri chiziqlar)
function createSmoothLathe(points, segments = 48) {
  const vecs = points.map(([x, y]) => new THREE.Vector2(x, y));
  const curve = new THREE.SplineCurve(vecs);
  const smoothPoints = curve.getPoints(64);
  return new THREE.LatheGeometry(smoothPoints, segments);
}

const PIECE_PROFILES = {
  p: [
    [0, 0], [0.33, 0], [0.34, 0.05], [0.30, 0.09], [0.27, 0.14],
    [0.21, 0.20], [0.16, 0.34], [0.12, 0.50], [0.17, 0.55],
    [0.11, 0.59], [0.09, 0.62], [0, 0.62],
  ],
  r: [
    [0, 0], [0.36, 0], [0.37, 0.06], [0.32, 0.11], [0.28, 0.17],
    [0.22, 0.25], [0.19, 0.50], [0.17, 0.70], [0.24, 0.76],
    [0.26, 0.86], [0.19, 0.86], [0.19, 0.78], [0, 0.78],
  ],
  n: [
    [0, 0], [0.36, 0], [0.37, 0.06], [0.32, 0.11], [0.28, 0.17],
    [0.23, 0.24], [0.20, 0.32], [0, 0.32],
  ],
  b: [
    [0, 0], [0.36, 0], [0.37, 0.06], [0.32, 0.11], [0.27, 0.17],
    [0.20, 0.26], [0.15, 0.48], [0.13, 0.64], [0.20, 0.70],
    [0.14, 0.75], [0.19, 0.86], [0.15, 0.98], [0.06, 1.07], [0, 1.09],
  ],
  q: [
    [0, 0], [0.39, 0], [0.40, 0.06], [0.34, 0.12], [0.29, 0.19],
    [0.22, 0.28], [0.17, 0.54], [0.14, 0.76], [0.23, 0.83],
    [0.17, 0.89], [0.25, 1.06], [0.19, 1.12], [0.11, 1.17], [0, 1.19],
  ],
  k: [
    [0, 0], [0.41, 0], [0.42, 0.07], [0.36, 0.13], [0.31, 0.20],
    [0.23, 0.30], [0.18, 0.60], [0.15, 0.84], [0.25, 0.91],
    [0.19, 0.97], [0.26, 1.16], [0.20, 1.24], [0.10, 1.29], [0, 1.31],
  ],
};

// Ot (Knight) boshining haqiqiy 3D silueti
function createKnightHeadGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.14, 0);
  shape.bezierCurveTo(-0.20, 0.18, -0.22, 0.42, -0.10, 0.62); // Yoli va orqa bo'yin
  shape.lineTo(-0.07, 0.74); // Quloq
  shape.lineTo(0.02, 0.65);  // Peshona
  shape.bezierCurveTo(0.14, 0.60, 0.25, 0.48, 0.28, 0.36); // Tumshuq
  shape.bezierCurveTo(0.28, 0.28, 0.21, 0.25, 0.14, 0.29); // Jag'
  shape.bezierCurveTo(0.06, 0.33, 0.03, 0.26, 0.11, 0.14); // Bo'yin oldi
  shape.lineTo(0.16, 0);
  shape.closePath();

  const extrudeSettings = {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 6,
  };

  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geo.translate(0, 0, -0.07);
  return geo;
}

// 3. 3D Shaxmat figurasi komponenti
function ChessPiece({ type, color, position, isSelected, onClick }) {
  const bodyGeo = useMemo(() => createSmoothLathe(PIECE_PROFILES[type]), [type]);
  const knightGeo = useMemo(() => (type === "n" ? createKnightHeadGeometry() : null), [type]);

  const materialProps =
    color === "w"
      ? {
          color: "#f6ebd4",
          roughness: 0.18,
          metalness: 0.04,
          clearcoat: 0.75,
          clearcoatRoughness: 0.15,
        }
      : {
          color: "#111215",
          roughness: 0.12,
          metalness: 0.18,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
        };

  const rookBattlements = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI * 2) / 6);
  const queenCrownPoints = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI * 2) / 8);

  return (
    <group
      position={[position[0], isSelected ? 0.28 : 0.06, position[2]]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Asosiy tana */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        <meshPhysicalMaterial {...materialProps} />
      </mesh>

      {/* Piyoda (Pawn) boshi */}
      {type === "p" && (
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.16, 32, 32]} />
          <meshPhysicalMaterial {...materialProps} />
        </mesh>
      )}

      {/* Ruh (Rook) tepasidagi 6 ta minora tishlari */}
      {type === "r" &&
        rookBattlements.map((angle, i) => (
          <mesh
            key={i}
            position={[Math.cos(angle) * 0.22, 0.90, Math.sin(angle) * 0.22]}
            rotation={[0, -angle, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.08, 0.12, 0.11]} />
            <meshPhysicalMaterial {...materialProps} />
          </mesh>
        ))}

      {/* Ot (Knight) 3D boshi */}
      {type === "n" && knightGeo && (
        <mesh
          geometry={knightGeo}
          position={[0, 0.30, 0]}
          rotation={[0, color === "w" ? Math.PI / 2 : -Math.PI / 2, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial {...materialProps} />
        </mesh>
      )}

      {/* Fil (Bishop) uchidagi sharcha */}
      {type === "b" && (
        <mesh position={[0, 1.12, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.055, 24, 24]} />
          <meshPhysicalMaterial {...materialProps} />
        </mesh>
      )}

      {/* Farzin (Queen) toji va tepasidagi sharcha */}
      {type === "q" && (
        <group>
          {queenCrownPoints.map((angle, i) => (
            <mesh
              key={i}
              position={[Math.cos(angle) * 0.22, 1.11, Math.sin(angle) * 0.22]}
              castShadow
            >
              <sphereGeometry args={[0.042, 16, 16]} />
              <meshPhysicalMaterial {...materialProps} />
            </mesh>
          ))}
          <mesh position={[0, 1.24, 0]} castShadow>
            <sphereGeometry args={[0.065, 24, 24]} />
            <meshPhysicalMaterial {...materialProps} />
          </mesh>
        </group>
      )}

      {/* Shoh (King) tepasidagi xoch */}
      {type === "k" && (
        <group position={[0, 1.41, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.065, 0.24, 0.065]} />
            <meshPhysicalMaterial {...materialProps} />
          </mesh>
          <mesh position={[0, 0.04, 0]} castShadow>
            <boxGeometry args={[0.20, 0.065, 0.065]} />
            <meshPhysicalMaterial {...materialProps} />
          </mesh>
        </group>
      )}
    </group>
  );
}

// 4. Yog'och 3D Doska komponenti
function ChessBoard3D({ game, selectedSquare, legalMoves, onSquareClick }) {
  const lightWood = useMemo(() => createWoodTexture("#c89d66", "#8c5e35"), []);
  const darkWood = useMemo(() => createWoodTexture("#5c3a21", "#2e1a0d"), []);
  const frameWood = useMemo(() => createWoodTexture("#a87b48", "#6e4722"), []);

  const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const board = game.board();

  return (
    <group>
      {/* Tashqi yog'och ramka */}
      <mesh position={[0, -0.12, 0]} receiveShadow castShadow>
        <boxGeometry args={[9.2, 0.32, 9.2]} />
        <meshStandardMaterial map={frameWood} roughness={0.45} />
      </mesh>

      {/* Ichki to'q chegara */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[8.25, 0.16, 8.25]} />
        <meshStandardMaterial color="#3b2314" roughness={0.5} />
      </mesh>

      {/* 64 ta katak va figuralar */}
      {board.map((row, rIdx) =>
        row.map((piece, cIdx) => {
          const squareName = `${files[cIdx]}${8 - rIdx}`;
          const isLight = (rIdx + cIdx) % 2 === 0;
          const x = cIdx - 3.5;
          const z = rIdx - 3.5;
          const isSelected = selectedSquare === squareName;
          const isLegal = legalMoves.includes(squareName);

          return (
            <group key={squareName}>
              {/* Katak */}
              <mesh
                position={[x, 0.04, z]}
                receiveShadow
                onClick={(e) => {
                  e.stopPropagation();
                  onSquareClick(squareName);
                }}
              >
                <boxGeometry args={[1, 0.08, 1]} />
                <meshStandardMaterial
                  map={isLight ? lightWood : darkWood}
                  color={isSelected ? "#34d399" : "#ffffff"}
                  roughness={0.88}
                  metalness={0.0}
                />
              </mesh>

              {/* Ruxsat etilgan yurish indikatori */}
              {isLegal && (
                <mesh
                  position={[x, 0.09, z]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSquareClick(squareName);
                  }}
                >
                  <ringGeometry args={[0.14, 0.26, 24]} />
                  <meshBasicMaterial color="#10b981" transparent opacity={0.9} />
                </mesh>
              )}

              {/* Figura */}
              {piece && (
                <ChessPiece
                  type={piece.type}
                  color={piece.color}
                  position={[x, 0, z]}
                  isSelected={isSelected}
                  onClick={() => onSquareClick(squareName)}
                />
              )}
            </group>
          );
        })
      )}
    </group>
  );
}

// 5. Asosiy eksport qilinadigan komponent
export default function Chess3D({ mode = "local" }) {
  const { user, t } = useApp();
  const [game, setGame] = useState(() => new Chess());
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);

  const socketRef = useRef(null);
  const roomIdRef = useRef(null);
  const [onlineStatus, setOnlineStatus] = useState(mode === "online" ? "searching" : "local");
  const [myColor, setMyColor] = useState("w");
  const [opponentName, setOpponentName] = useState("");

  useEffect(() => {
    if (mode !== "online") return;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || "http://localhost:5000";
    const socket = io(socketUrl, {
      timeout: 2500,
      reconnectionAttempts: 2,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setOnlineStatus("searching");
      socket.emit("find_match", {
        username: user.username,
        elo: user.elo.rapid,
        mode: "3D Chess",
      });
    });

    socket.on("match_found", (data) => {
      roomIdRef.current = data.roomId;
      setOnlineStatus("matched");
      setMyColor(data.color || "w");
      setOpponentName(data.opponentName || "Player");
      setGame(new Chess());
      setSelectedSquare(null);
      setLegalMoves([]);
    });

    socket.on("opponent_move", ({ from, to, promotion }) => {
      setGame((prev) => {
        const next = new Chess(prev.fen());
        next.move({ from, to, promotion: promotion || "q" });
        return next;
      });
    });

    socket.on("connect_error", () => {
      // Keep playing seamlessly against AI while server is offline
      setOnlineStatus("ai_fallback");
      socket.disconnect();
    });

    return () => {
      socket.disconnect();
    };
  }, [mode, user.username, user.elo.rapid]);

  // AI plays Black automatically when in online mode before a real human is matched
  useEffect(() => {
    if (mode !== "online" || onlineStatus === "matched") return;
    if (game.turn() !== "b" || game.isGameOver()) return;

    const timer = setTimeout(() => {
      const best = getBestMove(game.fen(), "medium");
      if (best) {
        setGame((prev) => {
          const next = new Chess(prev.fen());
          next.move(best);
          return next;
        });
      }
    }, 420);

    return () => clearTimeout(timer);
  }, [mode, onlineStatus, game]);

  const handleSquareClick = (square) => {
    if (mode === "online") {
      if (onlineStatus === "matched" && game.turn() !== myColor) return;
      if (onlineStatus !== "matched" && game.turn() !== "w") return;
    }

    if (selectedSquare && legalMoves.includes(square)) {
      const nextGame = new Chess(game.fen());
      const move = nextGame.move({ from: selectedSquare, to: square, promotion: "q" });
      if (move) {
        setGame(nextGame);
        setSelectedSquare(null);
        setLegalMoves([]);
        if (mode === "online" && onlineStatus === "matched" && socketRef.current && roomIdRef.current) {
          socketRef.current.emit("make_move", {
            roomId: roomIdRef.current,
            from: move.from,
            to: move.to,
            promotion: "q",
          });
        }
        return;
      }
    }

    const piece = game.get(square);
    const allowedColor =
      mode === "online" ? (onlineStatus === "matched" ? myColor : "w") : game.turn();
    if (piece && piece.color === allowedColor && piece.color === game.turn()) {
      setSelectedSquare(square);
      const moves = game.moves({ square, verbose: true }).map((m) => m.to);
      setLegalMoves(moves);
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  };

  const statusText = game.isCheckmate()
    ? game.turn() === "w"
      ? t.chess3d.checkmateBlack
      : t.chess3d.checkmateWhite
    : game.isDraw()
    ? t.chess3d.draw
    : `${game.turn() === "w" ? t.chess3d.turnWhite : t.chess3d.turnBlack}${
        game.inCheck() ? t.chess3d.check : ""
      }`;

  const isMobile = typeof window !== "undefined" && window.innerWidth < 640;

  return (
    <div className="relative w-full h-[430px] sm:h-[650px] bg-black rounded-2xl overflow-hidden border border-white/10">
      {/* Yuqori holat paneli */}
      <div className="absolute top-2.5 left-2.5 right-2.5 sm:right-auto sm:top-4 sm:left-4 z-10 flex flex-wrap items-center gap-2 sm:gap-3 bg-[#111822]/90 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl border border-white/10 text-white text-xs sm:text-sm">
        <span className="font-semibold text-emerald-400">{statusText}</span>
        {mode === "online" && onlineStatus === "matched" && (
          <span className="text-xs text-[#10B981] font-semibold">
            • {t.chess3d.matchedWith} {opponentName} ({game.turn() === myColor ? t.chess3d.yourTurn : t.chess3d.oppTurn})
          </span>
        )}
        {mode === "online" && onlineStatus !== "matched" && (
          <span className="inline-flex items-center gap-1.5 text-xs text-[#F59E0B] font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#F59E0B] animate-pulse" />
            {t.chess3d.playingAiWaiting}
          </span>
        )}
        <button
          onClick={() => {
            setGame(new Chess());
            setSelectedSquare(null);
            setLegalMoves([]);
          }}
          className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold rounded-lg text-xs cursor-pointer"
        >
          {t.chess3d.restart}
        </button>
      </div>

      {/* 3D Sahna — Tepadagi chiroq o'chirilgan va doska qimirlamaydigan qilingan */}
      <Canvas shadows camera={{ position: isMobile ? [0, 10.5, 13.5] : [0, 7.8, 8.2], fov: isMobile ? 45 : 40 }}>
        <color attach="background" args={["#05070a"]} />
        <ambientLight intensity={1.35} />
        <directionalLight
          position={[4, 6, 8]}
          intensity={0.6}
          castShadow
          shadow-mapSize={[2048, 2048]}
        />

        <ChessBoard3D
          game={game}
          selectedSquare={selectedSquare}
          legalMoves={legalMoves}
          onSquareClick={handleSquareClick}
        />

        <ContactShadows position={[0, -0.28, 0]} opacity={0.55} scale={14} blur={2} />
        <OrbitControls
          enableRotate={false}
          enableZoom={false}
          enablePan={false}
        />
      </Canvas>
    </div>
  );
}