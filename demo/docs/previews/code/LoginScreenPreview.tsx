import { ScaledStage } from "../../components/ScaledStage";
import { SplitLoginExample } from "../examples/login-screen.example";

const DESIGN_WIDTH = 1200;

const DESIGN_HEIGHT = 720;

export function LoginScreenPreview() {
  return (
    <ScaledStage designWidth={DESIGN_WIDTH} designHeight={DESIGN_HEIGHT}>
      <SplitLoginExample />
    </ScaledStage>
  );
}
