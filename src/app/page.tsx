
import Visualizer from "@/components/Visualizer";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "SortingViz - Mesmerizing Algorithms",
  description: "A high-performance visualizer for sorting algorithms. Built with Next.js & Canvas.",
};

export default function Home() {
  return (
    <Visualizer />
  );
}
