import { useEffect, useRef, useState } from "react";

interface WindowState {
  id: number;
  color: string;
  top: number;
  left: number;
  zIndex: number;
  width: number;
  height: number;
}

const DEFAULT_WINDOW_WIDTH = 320;
const DEFAULT_WINDOW_HEIGHT = 200;

function App() {
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [action, setAction] = useState<"idle" | "dragging">("idle");
  const [activeWindowId, setActiveWindowId] = useState<number | null>(null);
  const [snapIndicator, setSnapIndicator] = useState<"left" | "right" | "top" | "bottom" | "none">("none");


  const idCounter = useRef(0);
  const actionStateRef = useRef({
    startLeft: 0,
    startTop: 0,
    startX: 0,
    startY: 0,
  });
  const zIndexCounter = useRef(0);


  useEffect(() => {
    const handleMouseMove = (event: globalThis.MouseEvent) => {
      if (action !== "dragging" || !activeWindowId) return;

      const activeWindow = windows.find(win => win.id === activeWindowId);
      if (!activeWindow) return;

      const { clientX, clientY } = event;
      const { startX, startY, startLeft, startTop } = actionStateRef.current;

      const newLeft = startLeft + (clientX - startX);
      const newTop = startTop + (clientY - startY);


      const snapThreshold = 30;
       if (newLeft < snapThreshold) {
        setSnapIndicator("left");
      } else if (newLeft > window.innerWidth - activeWindow.width - snapThreshold) {
        setSnapIndicator("right");
      } else if (newTop < snapThreshold) {
        setSnapIndicator("top");
      } else if (newTop > window.innerHeight - activeWindow.height - snapThreshold) {
        setSnapIndicator("bottom");
      } else {
        setSnapIndicator("none");
      }

      setWindows((currentWindows) =>
        currentWindows.map((win) =>
          win.id === activeWindowId
            ? { ...win, left: newLeft, top: newTop }
            : win
        )
      );
    };

    const handleMouseUp = () => {

      if (action !== "dragging" || !activeWindowId) return;

      if (snapIndicator !== "none") {
        setWindows((currentWindows) =>
        currentWindows.map((win) => {
          if (win.id === activeWindowId) {
            switch (snapIndicator) {
              case "left":
                return { ...win, top: 0, left: 0, width: window.innerWidth / 2, height: window.innerHeight };
              case "right":
                return { ...win, top: 0, left: window.innerWidth / 2, width: window.innerWidth / 2, height: window.innerHeight };
              case "top":
                return { ...win, top: 0, left: 0, width: window.innerWidth, height: window.innerHeight / 2 };
              case "bottom":
                return { ...win, top: window.innerHeight / 2, left: 0, width: window.innerWidth, height: window.innerHeight / 2 };
              default:
                return win;
            }
          }
          return win;
        })
      );
      }

      setAction("idle");
      setActiveWindowId(null);
      setSnapIndicator("none");
    };

    if (action === "dragging") {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      document.body.style.overflow = "hidden";
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [action, activeWindowId, snapIndicator, windows]);

  const generateRandomHexColor = () => {
    let color = Math.floor(Math.random() * 0x1000000).toString(16);
    while (color.length < 6) {
      color = "0" + color;
    }
    return "#" + color;
  };

  const handleWindowGenerate = () => {
    idCounter.current++;
    zIndexCounter.current++;
    const newWindow: WindowState = {
      id: idCounter.current,
      color: generateRandomHexColor(),
      top: Math.random() * (window.innerHeight - DEFAULT_WINDOW_HEIGHT),
      left: Math.random() * (window.innerWidth - DEFAULT_WINDOW_WIDTH),
      zIndex: zIndexCounter.current,
      width: DEFAULT_WINDOW_WIDTH,
      height: DEFAULT_WINDOW_HEIGHT,
    };
    setWindows((prevWindows) => [...prevWindows, newWindow]);
  };

  const handleCloseWindow = (id: number) => {
    console.log("Closing window with id:", id);
    setWindows((prevWindows) =>
      prevWindows.filter((window) => window.id !== id)
    );
  };

  const handleMouseDownOnHeader = (
    e: React.MouseEvent<HTMLDivElement, MouseEvent>,
    id: number
  ) => {
    e.stopPropagation();

    const windowToDrag = windows.find((win) => win.id === id);
    if (!windowToDrag) return;

    setAction("dragging");
    setActiveWindowId(id);
    zIndexCounter.current++;
    
    const detachedWindow = {
      ...windowToDrag,
      width: DEFAULT_WINDOW_WIDTH,
      height: DEFAULT_WINDOW_HEIGHT,
      left: e.clientX - DEFAULT_WINDOW_WIDTH / 2,
      top: e.clientY - 20, // Adjust for header height
      zIndex: zIndexCounter.current,
    };

    setWindows((prevWindows) =>
      prevWindows.map((win) => (win.id === id ? detachedWindow : win))
    );

    actionStateRef.current = {
      startLeft: detachedWindow.left,
      startTop: detachedWindow.top,
      startX: e.clientX,
      startY: e.clientY,
    };
    
  };

  const getIndicatorStyle = (): React.CSSProperties => {
    const baseStyle: React.CSSProperties = {
      position: "fixed" as React.CSSProperties["position"],
      backgroundColor: "rgba(107, 114, 128, 0.2)", // bg-gray-500/20
      zIndex: 50,
      transition: "all 0.2s ease-in-out",
    };
    switch (snapIndicator) {
      case "left":
        return { ...baseStyle, top: 0, left: 0, width: "10vw", height: "100vh" };
      case "right":
        return { ...baseStyle, top: 0, right: 0, width: "10vw", height: "100vh" };
      case "top":
        return { ...baseStyle, top: 0, left: 0, width: "100vw", height: "10vh" };
      case "bottom":
        return { ...baseStyle, bottom: 0, left: 0, width: "100vw", height: "10vh" };
      default:
        return { display: "none" };
    }
  };
  

  return (
    <div>
      {snapIndicator !== "none" && <div style={getIndicatorStyle()} />}
      
      {windows.map((win) => (
        <div
          key={win.id}
          className="window border-2 w-80 h-50 absolute flex flex-col"
          style={{
            backgroundColor: win.color,
            top: `${win.top}px`,
            left: `${win.left}px`,
            zIndex: win.zIndex,
            width: `${win.width}px`,
            height: `${win.height}px`,
            transition: 'width 0.2s ease, height 0.2s ease', 
          }}
        >
          <div
            className="head h-9 bg-gray-800/50 flex justify-end"
            style={{ cursor: "move" }}
            onMouseDown={(e) => handleMouseDownOnHeader(e, win.id)}
          >
            <button onMouseDown={(e) => e.stopPropagation()}
              onClick={() => handleCloseWindow(win.id)}
              className="cross h-9 w-9 bg-red-600 text-center pt-1 font-bold text-white position-relative"
            >
              X
            </button>
          </div>
          <div className="content text-center flex-grow flex justify-center items-center">
            <p>Node: {win.id}</p>
          </div>
        </div>
      ))}
      <button style={{ zIndex: 10000 }}
        onClick={handleWindowGenerate}
        className="fixed bottom-8 right-8 h-12 w-12 bg-gray-800 rounded-full text-white text-2xl shadow-lg hover:bg-gray-700 transition-transform duration-200 ease-in-out transform hover:scale-110"
      >
        +
      </button>
    </div>
  );
}

export default App;