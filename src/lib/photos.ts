import type { StaticImageData } from "next/image";
import cityCentreTowers from "@/assets/photos/city-centre-towers.jpg";
import classroom from "@/assets/photos/classroom.jpg";
import deskAnalytics from "@/assets/photos/desk-analytics.jpg";
import motijheelAvenue from "@/assets/photos/motijheel-avenue.jpg";
import motijheelPark from "@/assets/photos/motijheel-park.jpg";
import motijheelSkyline from "@/assets/photos/motijheel-skyline.jpg";
import teamDiscussion from "@/assets/photos/team-discussion.jpg";
import teamTable from "@/assets/photos/team-table.jpg";

export interface Photo {
  src: StaticImageData;
  /** Which part stays in view when a wide band crops the photo, as a CSS object-position. */
  focus?: string;
  /** Required when the licence asks for attribution. Shown on the photo. */
  credit?: { label: string; href: string };
}

// Sources and licences are in docs/IMAGE-CREDITS.md. The people are stock images, never present them as MYHRCRAFT staff, clients or learners.
export const PHOTOS = {
  teamTable: { src: teamTable },
  teamDiscussion: { src: teamDiscussion, focus: "50% 30%" },
  desk: { src: deskAnalytics },
  skyline: { src: motijheelSkyline },
  park: { src: motijheelPark },
  avenue: { src: motijheelAvenue },
  cityCentre: { src: cityCentreTowers },
  classroom: {
    src: classroom,
    focus: "50% 92%",
    credit: { label: "Photo: Lahsim Niasoh, CC BY-SA 4.0", href: "https://commons.wikimedia.org/wiki/File:Inside_Brac_University_Badda_Classroom.jpg" },
  },
} satisfies Record<string, Photo>;
