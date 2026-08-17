import { Runtime } from "@/components/Runtime";
import { SmoothScroll } from "@/components/SmoothScroll";
import { TransportRail } from "@/components/TransportRail";
import { Cursor } from "@/components/Cursor";
import { Splice } from "@/components/Splice";
import { CountIn } from "@/components/sections/CountIn";
import { Tempo } from "@/components/sections/Tempo";
import { Kit } from "@/components/sections/Kit";
import { SetList } from "@/components/sections/SetList";
import { InPhase } from "@/components/sections/InPhase";
import { CountUsIn } from "@/components/sections/CountUsIn";

export default function Page() {
  return (
    <Runtime>
      {/* First in the DOM so it is the first thing a keyboard reaches. */}
      <a className="skip" href="#main">
        Skip the transport
      </a>
      <SmoothScroll />
      <TransportRail />
      <Cursor />
      <main id="main" tabIndex={-1}>
        <CountIn />
        <Splice index="01" label="Tempo" />
        <Tempo />
        <Splice index="02" label="The kit" polarity="chalk" />
        <Kit />
        <Splice index="03" label="The set" />
        <SetList />
        <Splice index="04" label="In phase" />
        <InPhase />
        <Splice index="05" label="Count us in" polarity="chalk" />
        <CountUsIn />
      </main>
    </Runtime>
  );
}
