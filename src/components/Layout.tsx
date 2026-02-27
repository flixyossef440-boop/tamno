import BottomNav from "./BottomNav";

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-screen bg-background pb-20">
      <main>{children}</main>
      <BottomNav />
    </div>
  );
};

export default Layout;
