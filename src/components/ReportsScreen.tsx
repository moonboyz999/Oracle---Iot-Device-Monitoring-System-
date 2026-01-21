import { ArrowLeft, Download, Share2, TrendingUp, TrendingDown, Zap } from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useState, useEffect } from "react";
import { jsPDF } from "jspdf";
import { firebaseDeviceAPI } from "../lib/firebaseDeviceAPI";

interface ReportsScreenProps {
  onBack: () => void;
}

// Malaysian electricity rate (RM per kWh) - typical residential rate
const ELECTRICITY_RATE = 0.40; // RM 0.40 per kWh

export function ReportsScreen({ onBack }: ReportsScreenProps) {
  const [dailyData, setDailyData] = useState<{ day: string; usage: number }[]>([]);
  const [monthlyData, setMonthlyData] = useState<{ month: string; usage: number }[]>([]);
  const [topRooms, setTopRooms] = useState<{ room: string; usage: number; change: number }[]>([]);
  const [thisMonthTotal, setThisMonthTotal] = useState<number>(0);
  const [avgDaily, setAvgDaily] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [lastReadingAt, setLastReadingAt] = useState<Date | null>(null);
  const [deviceCount, setDeviceCount] = useState<number>(0);

  useEffect(() => {
    loadReportData();
  }, []);

  // Build usage data from stored power readings in Firebase
  const loadReportData = async () => {
    try {
      setIsLoading(true);
      // Discover devices and gather readings (aggregate across all linked devices)
      const devices = await firebaseDeviceAPI.getDevices();
      const linked = devices.filter(d => d.roomNumber !== 'Unassigned');
      const deviceIds = linked.length > 0 ? linked.map(d => d.id) : ['eb5818581c3005c3c25gov'];
      setDeviceCount(deviceIds.length);

      const readingsArrays = await Promise.all(
        deviceIds.map(id => firebaseDeviceAPI.getPowerHistory(id))
      );
      const readings = readingsArrays.flat();

      if (!readings || readings.length === 0) {
        setDailyData([]);
        setMonthlyData([]);
        setTopRooms([]);
        setThisMonthTotal(0);
        setAvgDaily(0);
        setLastReadingAt(null);
        return;
      }

      // Sort ascending by time to calculate deltas
      const sorted = [...readings].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
      setLastReadingAt(sorted[sorted.length - 1]?.timestamp || null);

      // Estimate energy in kWh using trapezoid between readings
      const energyByDay: Record<string, number> = {};
      for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const curr = sorted[i];
        const deltaSec = (curr.timestamp.getTime() - prev.timestamp.getTime()) / 1000;
        if (deltaSec <= 0) continue;
        const avgPowerW = (prev.power + curr.power) / 2;
        const kwh = (avgPowerW * deltaSec) / 3600000; // W * s -> Wh -> kWh
        const dayKey = prev.timestamp.toISOString().split('T')[0];
        energyByDay[dayKey] = (energyByDay[dayKey] || 0) + kwh;
      }

      // Build daily data for last 7 days
      const today = new Date();
      const daily: { day: string; usage: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
        const key = d.toISOString().split('T')[0];
        const label = d.toLocaleDateString(undefined, { weekday: 'short' });
        daily.push({ day: label, usage: Number((energyByDay[key] || 0).toFixed(2)) });
      }

      // Build monthly data (last 6 months) based on day buckets
      const monthly: { month: string; usage: number }[] = [];
      const monthBuckets: Record<string, number> = {};
      Object.entries(energyByDay).forEach(([dayKey, val]) => {
        const [year, month] = dayKey.split('-');
        const mKey = `${year}-${month}`;
        monthBuckets[mKey] = (monthBuckets[mKey] || 0) + val;
      });
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString(undefined, { month: 'short' });
        monthly.push({ month: label, usage: Number((monthBuckets[key] || 0).toFixed(1)) });
      }

      // Simple top rooms placeholder (single device available)
      const generatedTopRooms = [
        { room: 'Room A12', usage: Number((monthly[monthly.length - 1]?.usage || 0).toFixed(1)), change: 0 }
      ];

      setDailyData(daily);
      setMonthlyData(monthly);
      setTopRooms(generatedTopRooms);

      const monthTotal = monthly[monthly.length - 1]?.usage || 0;
      const dailyAvg = daily.length ? daily.reduce((s, d) => s + d.usage, 0) / daily.length : 0;
      setThisMonthTotal(Number(monthTotal.toFixed(2)));
      setAvgDaily(Number(dailyAvg.toFixed(2)));

    } catch (error) {
      console.error('Error loading Tuya report data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderNoData = (title: string, body: string) => (
    <Card className="p-8 bg-white text-center">
      <div className="text-[#78909C] mb-4">
        <TrendingUp className="w-12 h-12 mx-auto mb-3 text-[#E0E0E0]" />
        <h3 className="text-[#263238] mb-2">{title}</h3>
        <p className="text-sm mb-1">{body}</p>
        {lastReadingAt ? (
          <p className="text-xs text-[#78909C]">Last reading: {lastReadingAt.toLocaleString()}</p>
        ) : (
          <p className="text-xs text-[#78909C]">No readings received yet.</p>
        )}
      </div>
    </Card>
  );

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 20;
      let yPos = margin;
      
      // Header
      pdf.setFillColor(8, 121, 107); // #08796B
      pdf.rect(0, 0, pageWidth, 50, 'F');
      
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(24);
      pdf.text('Power Usage Report', margin, 25);
      
      pdf.setFontSize(12);
      pdf.text(`Generated: ${new Date().toLocaleDateString()}`, margin, 35);
      
      yPos = 60;
      
      // Quick Stats
      pdf.setTextColor(0, 0, 0);
      pdf.setFontSize(16);
      pdf.text('Summary', margin, yPos);
      yPos += 10;
      
      pdf.setFontSize(12);
      pdf.text(`This Month Total: ${thisMonthTotal} kWh`, margin, yPos);
      yPos += 8;
      pdf.text(`Average Daily: ${avgDaily} kWh (RM ${(avgDaily * ELECTRICITY_RATE).toFixed(2)}/day)`, margin, yPos);
      yPos += 8;
      pdf.text(`Rate: RM ${ELECTRICITY_RATE.toFixed(2)} per kWh`, margin, yPos);
      yPos += 15;
      
      // Daily Usage
      if (dailyData.length > 0) {
        pdf.setFontSize(16);
        pdf.text('Weekly Usage Pattern', margin, yPos);
        yPos += 10;
        
        pdf.setFontSize(10);
        dailyData.forEach((day) => {
          pdf.text(`${day.day}: ${day.usage} kWh`, margin + 5, yPos);
          yPos += 6;
        });
        yPos += 10;
      }
      
      // Monthly Usage
      if (monthlyData.length > 0) {
        pdf.setFontSize(16);
        pdf.text('6-Month Trend', margin, yPos);
        yPos += 10;
        
        pdf.setFontSize(10);
        monthlyData.forEach((month) => {
          pdf.text(`${month.month}: ${month.usage} kWh`, margin + 5, yPos);
          yPos += 6;
        });
        yPos += 10;
      }
      
      // Top Rooms
      if (topRooms.length > 0) {
        if (yPos > 240) {
          pdf.addPage();
          yPos = margin;
        }
        
        pdf.setFontSize(16);
        pdf.text('Top 5 High-Usage Rooms', margin, yPos);
        yPos += 10;
        
        pdf.setFontSize(10);
        topRooms.forEach((room, index) => {
          const changeSymbol = room.change > 0 ? '↑' : '↓';
          pdf.text(`${index + 1}. ${room.room}: ${room.usage} kWh/week ${changeSymbol}${Math.abs(room.change)}%`, margin + 5, yPos);
          yPos += 7;
        });
      }
      
      const fileName = `Power-Usage-Report-${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(fileName);
      
      console.log('PDF saved successfully:', fileName);
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert(`Failed to generate PDF: ${(error as Error).message || 'Unknown error'}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareReport = async () => {
    const reportText = `Power Usage Report\n\nThis Month: ${thisMonthTotal} kWh\nAvg. Daily: ${avgDaily} kWh\n\nGenerated on ${new Date().toLocaleDateString()}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Power Usage Report',
          text: reportText,
        });
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          console.error('Error sharing:', error);
        }
      }
    } else {
      // Fallback: Copy to clipboard
      try {
        await navigator.clipboard.writeText(reportText);
        alert('Report summary copied to clipboard!');
      } catch (error) {
        console.error('Error copying to clipboard:', error);
        alert('Unable to share report. Please try exporting as PDF instead.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-24">
      {/* Header */}
      <div className="bg-[#08796B] text-white px-6 pt-8 pb-6 rounded-b-[2rem]">
        <div className="flex items-center gap-4 mb-4">
          <button 
            onClick={onBack}
            className="p-2 hover:bg-white/20 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl">Reports</h1>
            <p className="text-white/80 text-sm">Usage analytics & insights</p>
              <p className="text-white/70 text-xs">Devices monitored: {deviceCount || 0}</p>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-white/95 p-4 border-0">
            <p className="text-xs text-[#78909C] mb-1">This Month</p>
            <p className="text-2xl text-[#263238]">{isLoading ? '--' : thisMonthTotal}</p>
            <p className="text-xs text-[#78909C]">kWh</p>
          </Card>
          <Card className="bg-white/95 p-4 border-0">
            <p className="text-xs text-[#78909C] mb-1">Avg. Daily</p>
            <p className="text-2xl text-[#263238]">{isLoading ? '--' : avgDaily}</p>
            <p className="text-xs text-[#78909C]">
              kWh • {isLoading ? '--' : `RM ${(avgDaily * ELECTRICITY_RATE).toFixed(2)}`}/day
            </p>
          </Card>
        </div>
      </div>

      <div className="px-6 py-6">
        <Tabs defaultValue="daily" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-white mb-6">
            <TabsTrigger value="daily">Daily</TabsTrigger>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="top-rooms">Top Rooms</TabsTrigger>
          </TabsList>

          {/* Daily Summary */}
          <TabsContent value="daily" className="space-y-4">
            {dailyData.length === 0 ? (
              renderNoData('No Daily Usage Data', 'Usage data will appear here once power monitoring begins.')
            ) : (
              <>
                <Card className="p-5 bg-white">
                  <h3 className="mb-4">Weekly Usage Pattern</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={dailyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E0E0E0" />
                      <XAxis 
                        dataKey="day" 
                        tick={{ fontSize: 12 }}
                        stroke="#78909C"
                      />
                      <YAxis 
                        tick={{ fontSize: 12 }}
                        stroke="#78909C"
                        label={{ value: 'kWh', angle: -90, position: 'insideLeft', style: { fontSize: 12 } }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'white', 
                          border: '1px solid #E0E0E0',
                          borderRadius: '8px',
                          fontSize: '14px'
                        }}
                      />
                      <Bar dataKey="usage" fill="#08796B" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>

                <Card className="p-5 bg-white">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4>Average Daily Consumption</h4>
                      <p className="text-3xl text-[#263238] mt-1">{avgDaily} kWh</p>
                      <p className="text-lg text-[#08796B] mt-1 font-semibold">
                        RM {(avgDaily * ELECTRICITY_RATE).toFixed(2)}/day
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-[#78909C]">
                      <TrendingDown className="w-5 h-5" />
                      <span>Based on 7 days</span>
                    </div>
                  </div>
                  <p className="text-sm text-[#78909C]">
                    Cost based on RM {ELECTRICITY_RATE.toFixed(2)} per kWh
                  </p>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Monthly Report */}
          <TabsContent value="monthly" className="space-y-4">
            {monthlyData.length === 0 ? (
              renderNoData('No Monthly Usage Data', 'Monthly reports will be generated after collecting usage data.')
            ) : (
              <>
                <Card className="p-5 bg-white">
                  <h3 className="mb-4">6-Month Usage Trend</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E0E0E0" />
                      <XAxis 
                        dataKey="month" 
                        tick={{ fontSize: 12 }}
                        stroke="#78909C"
                      />
                      <YAxis 
                        tick={{ fontSize: 12 }}
                        stroke="#78909C"
                        label={{ value: 'kWh', angle: -90, position: 'insideLeft', style: { fontSize: 12 } }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'white', 
                          border: '1px solid #E0E0E0',
                          borderRadius: '8px',
                          fontSize: '14px'
                        }}
                      />
                      <Bar dataKey="usage" fill="#08796B" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>

                <Card className="p-5 bg-white">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4>Total This Month</h4>
                      <p className="text-3xl text-[#263238] mt-1">{thisMonthTotal} kWh</p>
                    </div>
                    <div className="flex items-center gap-2 text-[#78909C]">
                      <TrendingUp className="w-5 h-5" />
                      <span>Current month</span>
                    </div>
                  </div>
                  <p className="text-sm text-[#78909C]">
                    Projected based on current usage
                  </p>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Top 5 High-Usage Rooms */}
          <TabsContent value="top-rooms" className="space-y-4">
            <h3 className="mb-3">Highest Consumption Rooms</h3>
            {topRooms.length === 0 ? (
              <Card className="p-8 bg-white text-center">
                <div className="text-[#78909C]">
                  <Zap className="w-12 h-12 mx-auto mb-3 text-[#E0E0E0]" />
                  <h3 className="text-[#263238] mb-2">No Usage Data Available</h3>
                  <p className="text-sm">Top consumption rooms will be ranked here once data is collected.</p>
                </div>
              </Card>
            ) : (
              topRooms.map((room, index) => (
                <Card key={room.room} className="p-4 bg-white">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-[#B2DFB8]/30 rounded-xl flex items-center justify-center flex-shrink-0">
                      <span className="text-[#08796B]">#{index + 1}</span>
                    </div>
                    <div className="flex-1">
                      <h4 className="mb-1">{room.room}</h4>
                      <p className="text-sm text-[#78909C]">{room.usage} kWh this week</p>
                    </div>
                    <div className={`flex items-center gap-1 ${
                      room.change > 0 ? 'text-[#E53935]' : 'text-[#3B8E3C]'
                    }`}>
                      {room.change > 0 ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      <span className="text-sm">{Math.abs(room.change)}%</span>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>

        {/* Export Buttons */}
        <div className="grid grid-cols-2 gap-3 mt-6">
          <Button 
            variant="outline" 
            className="border-[#08796B] text-[#08796B] h-12"
            onClick={handleExportPDF}
            disabled={isExporting || isLoading}
          >
            <Download className="w-4 h-4 mr-2" />
            {isExporting ? 'Generating...' : 'Export PDF'}
          </Button>
          <Button 
            className="bg-[#08796B] hover:bg-[#065D52] h-12"
            onClick={handleShareReport}
            disabled={isLoading}
          >
            <Share2 className="w-4 h-4 mr-2" />
            Share Report
          </Button>
        </div>
      </div>
    </div>
  );
}
