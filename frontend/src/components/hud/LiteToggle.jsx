import { Box, Map } from "lucide-react";

export const LiteToggle = ({ lite, setLite, webglAvailable }) => (
  <button type="button" className="lite-toggle" data-testid="lite-view-toggle-button" disabled={!webglAvailable} onClick={() => webglAvailable && setLite(!lite)}>
    {lite ? <Box size={16} /> : <Map size={16} />}
    {!webglAvailable ? "Lite 2D active" : lite ? "3D city" : "Lite 2D view"}
  </button>
);