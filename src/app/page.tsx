import {ClientView} from "@/components/browser-only";

import {HomeView} from "./home-view";

export default function Home() {
  return (
    <ClientView>
      <HomeView />
    </ClientView>
  );
}
