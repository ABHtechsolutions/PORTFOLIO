import { Hero } from "@/components/hero/Hero";
import { AboutTeam } from "@/components/about/AboutTeam";
import { Steps } from "@/components/steps/Steps";
import { stepPictures } from "@/components/steps/pictures";
import { Desk } from "@/components/work/Desk";
import { Tear } from "./Tear";
import { HandSteps } from "@/components/hand/HandSteps";
import { handPhotos } from "@/components/hand/photos";
import { Handheld } from "@/components/device/Handheld";
import { WhySite } from "@/components/why/WhySite";
import { ServicesGrid } from "@/components/services/ServicesGrid";
import type { AudienceId } from "@/data/audiences";

export function HomeContent({ audience }: { audience?: AudienceId }) {
  return (
    <>
      <Hero initial={audience} />
      <Tear paper="var(--hero-paper)" />
      <AboutTeam />
      <Tear paper="var(--accent)" kind={1} />
      <Steps pictures={stepPictures()} />
      <Tear paper="var(--paper)" kind={2} />
      <ServicesGrid />
      <Tear paper="#D5CDBF" />
      <WhySite initial={audience} />
      <Tear paper="var(--paper)" kind={1} />
      <Desk />
      <Tear paper="#FFFFFF" kind={2} />
      <Handheld />
      <Tear paper="#121110" kind={1} />
      <HandSteps photos={handPhotos()} />

      <Tear paper="var(--accent)" next="#FFFFFF" />
    </>
  );
}
