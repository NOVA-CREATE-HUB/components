/** One governed band of a scoring scheme: scores up to and including `threshold` fall in it. */
export interface ScoreMeterBand {
  rank: number;
  label: string;
  threshold: number;
}

export interface ScoreMeterProps {
  /** The score being read, on `1..max`. */
  score: number;
  /** Highest score the scheme can reach. */
  max: number;
  /** What is scored, such as "Inherent exposure". */
  label: string;
  /** Governed bands, any count. Without them the track shows no divisions. */
  bands?: readonly ScoreMeterBand[];
  /**
   * Colour of band `rank` of `count`. Defaults to the status ramp: success, then
   * warning, then error for the highest band.
   */
  bandColour?: (rank: number, count: number) => string;
  /** Paints the reading in the error colour and marks it invalid. */
  invalid?: boolean;
  className?: string;
}
