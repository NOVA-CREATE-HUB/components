import { Tabs, TabsContent, TabsList, TabsTrigger } from "@nova-create-hub/components";

export function TabsPillExample() {
  return (
    <Tabs defaultValue="account" variant="pill">
      <TabsList>
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="security">Security</TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
      </TabsList>
      <TabsContent value="account">
        Manage your profile details and contact information.
      </TabsContent>
      <TabsContent value="security">
        Update your password and two-factor authentication settings.
      </TabsContent>
      <TabsContent value="notifications">
        Choose which email and in-app alerts you receive.
      </TabsContent>
    </Tabs>
  );
}
