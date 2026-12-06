import { useEffect, useMemo, useState } from "react";
import { buildings } from "@/data/mockRun";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OpportunityCard } from "./OpportunityCard";
import { ApplicationKit } from "./ApplicationKit";

export const PlanDrawer = ({ open, setOpen, selectedBuildingId, opportunities, mode }) => {
  const visible = useMemo(() => {
    const filtered = opportunities.filter((item) => item.buildingId === selectedBuildingId);
    return filtered.length ? filtered : opportunities;
  }, [opportunities, selectedBuildingId]);
  const [activeKit, setActiveKit] = useState(visible[0]?.id);
  const building = buildings.find((item) => item.id === selectedBuildingId);

  useEffect(() => setActiveKit(visible[0]?.id), [visible]);
  const kit = visible.find((item) => item.id === activeKit) || visible[0];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="plan-drawer" closeTestId="plan-drawer-close-button" data-testid="plan-drawer">
        <SheetHeader className="plan-drawer__header">
          <p className="eyebrow" data-testid="plan-data-mode">{mode === "live" ? "Live connector + replay plan" : `${mode} dataset`}</p>
          <SheetTitle data-testid="plan-drawer-title">{building ? building.name : "Ranked opportunity plan"}</SheetTitle>
          <SheetDescription data-testid="plan-drawer-description">Source-linked, read-only results ranked against the active local profile.</SheetDescription>
        </SheetHeader>
        <Tabs defaultValue="ranked" className="plan-tabs">
          <TabsList data-testid="plan-tabs-list">
            <TabsTrigger value="ranked" data-testid="ranked-results-tab">Ranked items</TabsTrigger>
            <TabsTrigger value="kit" data-testid="application-kit-tab">Application Kit</TabsTrigger>
          </TabsList>
          <TabsContent value="ranked" className="drawer-scroll" data-testid="ranked-results-panel">
            {visible.map((item) => <OpportunityCard key={item.id} item={item} />)}
          </TabsContent>
          <TabsContent value="kit" className="drawer-scroll" data-testid="application-kit-panel">
            {visible.length > 1 && (
              <div className="kit-picker" data-testid="application-kit-picker">
                {visible.map((item) => (
                  <button key={item.id} type="button" className={activeKit === item.id ? "is-active" : ""} data-testid={`application-kit-${item.id}-button`} onClick={() => setActiveKit(item.id)}>
                    {item.provider}
                  </button>
                ))}
              </div>
            )}
            {kit && <ApplicationKit item={kit} />}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
};