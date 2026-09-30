import workFragment from "@/assets/work-fragment.jpg";
import workPortrait from "@/assets/work-portrait.jpg";
import workHorizon from "@/assets/work-horizon.jpg";

export type Work = {
  title: string;
  category: "Abstract" | "Portrait" | "Landscape" | "Minimalist";
  year: number;
  medium: string;
  image: string;
};

export const works: Work[] = [
  {
    title: "Fragment No. 7",
    category: "Abstract",
    year: 2024,
    medium: "Oil on canvas",
    image: workFragment,
  },
  {
    title: "Quiet Presence",
    category: "Portrait",
    year: 2024,
    medium: "Oil on canvas",
    image: workPortrait,
  },
  {
    title: "Horizon Study",
    category: "Landscape",
    year: 2023,
    medium: "Mixed media",
    image: workHorizon,
  },
];
