import WelcomeCard from "@/components/dashboard/WelcomeCard";
import BalanceCard from "@/components/dashboard/BalanceCard";
import OpeningBalanceCard from "@/components/dashboard/OpeningBalanceCard";
import TransactionsTable from "@/components/dashboard/TransactionsTable";
import { Card, CardContent } from "@/components/ui/card";

const Index = () => {
  return (
      <main className="flex-1 p-4 md:p-5 lg:p-8 bg-muted/20">
        <div className="max-w-7xl mx-auto space-y-6">
          
          {/* Header */}
          <div className="flex items-center gap-3 animate-fade-in">
            <div className="h-8 w-1.5 bg-primary rounded-full" />
            <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground">لوحة التحكم</h1>
          </div>

          {/* Bank Account */}
          <section className="animate-fade-in" style={{ animationDelay: "100ms" }}>
            <OpeningBalanceCard />
          </section>

          {/* Welcome + Balance Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-8 border-0 shadow-md rounded-2xl overflow-hidden animate-fade-in" style={{ animationDelay: "200ms" }}>
              <CardContent className="p-4 md:p-8">
                <WelcomeCard />
              </CardContent>
            </Card>
            <div className="lg:col-span-4 animate-fade-in" style={{ animationDelay: "300ms" }}>
              <BalanceCard />
            </div>
          </section>

          {/* Transactions */}
          <section className="animate-fade-in" style={{ animationDelay: "400ms" }}>
            <div className="flex items-center gap-3 mb-5">
              <div className="h-8 w-1.5 bg-primary rounded-full" />
              <h2 className="text-xl font-bold text-foreground">آخر العمليات المالية</h2>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TransactionsTable title="الإيرادات" type="income" />
              <TransactionsTable title="المصروفات" type="expense" />
            </div>
          </section>

        </div>
      </main>
  );
};

export default Index;
