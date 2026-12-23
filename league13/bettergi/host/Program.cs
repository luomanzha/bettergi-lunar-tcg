using Microsoft.ClearScript;
using Microsoft.ClearScript.V8;
using OpenCvSharp;
using System;
using System.IO;
using System.Diagnostics;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using Windows.Media.Ocr;
using Windows.Graphics.Imaging;
using Windows.Storage.Streams;

class Program {
 static int Main(string[] args){
  Console.OutputEncoding=System.Text.Encoding.UTF8;
  var app=AppContext.BaseDirectory;
  bool group=args.FirstOrDefault()=="--group";
  if(group)args=args.Skip(1).ToArray();
  bool replay=args.SequenceEqual(new[]{"--replay"}),check=args.SequenceEqual(new[]{"--check"});
  if(args.Length>0&&!check&&!replay)return 1;
  using var legacy=new Mutex(true,"LocalGITCGFocus12",out bool oldFree);
  using var mutex=new Mutex(true,@"Local\GITCGFocus12",out bool owned);
  if(!owned||!oldFree){Console.WriteLine("已有七圣召唤任务，请先停止。");return 1;}
  var game=new Game(replay,check);
  try{
   Directory.SetCurrentDirectory(Path.Combine(app,"..","JsScript","LunarDeck16"));
   foreach(string name in new[]{"ClearScriptV8.win-x64.dll","OpenCvSharpExtern.dll"}){
    var local=Path.Combine(app,name);
    if(!File.Exists(local))File.Copy(Path.Combine(app,"..","..",name),local);
   }
   // OpenCvSharp resolves native imports after switching to the JS directory.
   Environment.SetEnvironmentVariable("PATH",app+Path.PathSeparator+Environment.GetEnvironmentVariable("PATH"));
   if(group){
    if(!Console.IsInputRedirected)throw new Exception("请从 BetterGI 调度器运行此入口");
    // ShellTask closes the redirected input pipe when the group is disposed.
    new Thread(()=>{try{Console.OpenStandardInput().ReadByte();}catch{}finally{game.Stopped=true;}}){IsBackground=true}.Start();
   }
   if(!replay)game.Bind();
   using var engine=new V8ScriptEngine(V8ScriptEngineFlags.UseCaseInsensitiveMemberBinding|V8ScriptEngineFlags.EnableTaskPromiseConversion);
   engine.AddHostObject("OpenCvSharp",new HostTypeCollection("OpenCvSharp"));
   engine.AddHostType("RecognitionObject",typeof(RO));
   engine.AddHostObject("duelBridge",game);engine.AddHostObject("file",game);engine.AddHostObject("log",game);
   engine.AddHostObject("sleep",(Func<int,Task>)game.Delay);
   engine.AddHostObject("captureGameRegion",(Func<Region>)game.Capture);
   engine.AddHostObject("moveMouseTo",(Action<int,int>)game.Move);
   engine.AddHostObject("leftButtonDown",(Action)game.Down);engine.AddHostObject("leftButtonUp",(Action)game.Up);
   Console.CancelKeyPress+=(s,e)=>{e.Cancel=true;game.Stopped=true;};
   object result=engine.Evaluate(File.ReadAllText(replay?"replay.js":"main.js"));
   if(result is Task t)t.GetAwaiter().GetResult();else throw new Exception("脚本未启动");
   if(group && replay && game.Stopped)throw new Exception("Scheduler input closed early");
   if(!replay)Console.WriteLine(game.LastMessage);
   return 0;
  }catch(Exception e){Console.WriteLine(e.Message.Split((char)10)[0]);return 1;}
  finally{game.Up();}
 }
}
public class Game {
 [DllImport("user32")]static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
 [DllImport("user32")]static extern bool GetClientRect(IntPtr h,[Out]int[] r);
 [DllImport("user32")]static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32")]static extern IntPtr GetForegroundWindow();
 [DllImport("user32")]static extern bool IsIconic(IntPtr h);
 [DllImport("user32")]static extern short GetAsyncKeyState(int k);
 [DllImport("user32")]static extern bool ClientToScreen(IntPtr h,[In,Out]int[] pt);
 [DllImport("user32")]static extern bool SetCursorPos(int x,int y);
 [DllImport("user32")]static extern bool GetCursorPos([Out]int[] pt);
 [DllImport("user32")]static extern IntPtr WindowFromPoint(long p);
 [DllImport("user32")]static extern void mouse_event(int f,int x,int y,int data,int extra);
 [DllImport("user32")]static extern bool PrintWindow(IntPtr h,IntPtr dc,int flags);
 [DllImport("gdi32")]static extern IntPtr CreateCompatibleDC(IntPtr dc);
 [DllImport("gdi32")]static extern IntPtr CreateDIBSection(IntPtr dc,int[] info,int usage,out IntPtr bits,IntPtr obj,int offset);
 [DllImport("gdi32")]static extern IntPtr SelectObject(IntPtr dc,IntPtr obj);
 [DllImport("gdi32")]static extern bool DeleteObject(IntPtr obj);
 [DllImport("gdi32")]static extern bool DeleteDC(IntPtr dc);
 [DllImport("gdi32")]static extern bool GdiFlush();
 readonly bool replay;public bool CheckOnly{get;}
 internal volatile bool Stopped;
 IntPtr hwnd;Process process;bool held;int[] point;
 public Game(bool replay,bool check){this.replay=replay;CheckOnly=check;}
 internal void Bind(){
  SetThreadDpiAwarenessContext(-4);
  process=Process.GetProcessesByName("YuanShen").Single(p=>p.SessionId==Process.GetCurrentProcess().SessionId);
  hwnd=process.MainWindowHandle;if(hwnd==0||IsIconic(hwnd))throw new Exception("请先还原原神窗口");
  Console.WriteLine("只接管初始手牌，请保持原神在前台。F8 停止。等待切回原神…");
  SetForegroundWindow(hwnd);for(int i=0;i<150&&GetForegroundWindow()!=hwnd;i++){if(Stopped||GetAsyncKeyState(119)<0)throw new Exception("F8");Thread.Sleep(100);}
  Guard();
  var watcher=new Thread(()=>{while(!Stopped){if(GetAsyncKeyState(119)<0||GetForegroundWindow()!=hwnd)Stopped=true;Thread.Sleep(30);}}){IsBackground=true};watcher.Start();
 }
 public void Guard(){
  if(replay)return;
  SetThreadDpiAwarenessContext(-4);int[] r=new int[4];
  if(Stopped||GetAsyncKeyState(119)<0||GetForegroundWindow()!=hwnd||IsIconic(hwnd)||process.HasExited)throw new Exception("F8、退出或窗口失焦，停止");
  if(!GetClientRect(hwnd,r)||r[2]!=1920||r[3]!=1080)throw new Exception("请设置原神客户区为 1920×1080");
 }
 public async Task Delay(int ms){await Task.Delay(ms);Guard();}
 void Safe(){Guard();if(replay||CheckOnly)throw new Exception("只读检查，禁止操作");}
 public void Move(int x,int y){Safe();point=new[]{x,y};if(x<1||x>=1920||y<1||y>=1080||!ClientToScreen(hwnd,point)||WindowFromPoint(((long)point[1]<<32)|(uint)point[0])!=hwnd||!SetCursorPos(point[0],point[1]))throw new Exception("坐标异常或窗口遮挡");}
 public void Down(){Safe();int[] p=new int[2];if(held||!GetCursorPos(p)||!p.SequenceEqual(point)||WindowFromPoint(((long)p[1]<<32)|(uint)p[0])!=hwnd||GetAsyncKeyState(1)<0)throw new Exception("鼠标已移动或被占用");held=true;mouse_event(2,0,0,0,0);}
 public void Up(){if(held){mouse_event(4,0,0,0,0);held=false;}}
 public Region Capture(){Guard();if(replay)throw new Exception("replay");
  var dc=CreateCompatibleDC(0);var bmp=CreateDIBSection(dc,new[]{40,1920,-1080,0x200001,0,0,0,0,0,0},0,out var ptr,0,0);var old=SelectObject(dc,bmp);
  try{if(ptr==0||old==0||!PrintWindow(hwnd,dc,3))throw new Exception("无法捕获游戏");GdiFlush();Guard();using var m=Mat.FromPixelData(1080,1920,MatType.CV_8UC4,ptr);return new Region(m.CvtColor(ColorConversionCodes.BGRA2BGR));}
  finally{SelectObject(dc,old);DeleteObject(bmp);DeleteDC(dc);}
 }
 public Mat ReadImageMatSync(string name){if(name!=Path.GetFileName(name)||!name.EndsWith(".png"))throw new Exception("图片路径");return Cv2.ImRead(name);}
 public Region Sample(string name){if(!replay)throw new Exception();return new Region(ReadImageMatSync(name));}
 public void WriteTextSync(string path,string text,bool append){if(path!="trial.log"||!append)throw new Exception();File.AppendAllText(path,text);}
 public void Info(string text){if(replay)Console.WriteLine(text);else LastMessage=text;}
 public string LastMessage{get;private set;}
}
public class RO {public Rect? Area;
 public Mat TemplateImageGreyMat{get;set;} public double Threshold{get;set;} public int MaxMatchCount{get;set;}
 public static RO TemplateMatch(Mat m)=>new RO{TemplateImageGreyMat=m.CvtColor(ColorConversionCodes.BGR2GRAY)};
 public static RO Ocr(int x,int y,int w,int h)=>new RO{Area=new Rect(x,y,w,h)};
}
public class Hit:IDisposable{public string Text;public int X,Y,Width,Height; public void Dispose(){}}
public class Region:IDisposable {
 public Mat SrcMat; public Region(Mat m){SrcMat=m;} public void Dispose()=>SrcMat.Dispose();
 public Region DeriveCrop(int x,int y,int w,int h)=>new Region(new Mat(SrcMat,new Rect(x,y,w,h)));
 public Hit Find(RO ro){var list=FindMulti(ro);return list.Count>0?list[0]:new Hit();}
 public System.Collections.Generic.List<Hit> FindMulti(RO ro){
 var list=new System.Collections.Generic.List<Hit>();var t=ro.TemplateImageGreyMat;if(t==null){using var crop=new Mat(SrcMat,ro.Area.Value);list.Add(new Hit{Text=Reader.Read(crop).GetAwaiter().GetResult()});return list;}
 using var gray=SrcMat.CvtColor(ColorConversionCodes.BGR2GRAY);using var scores=gray.MatchTemplate(t,TemplateMatchModes.CCoeffNormed);
 while(list.Count<ro.MaxMatchCount){Cv2.MinMaxLoc(scores,out double min,out double max,out Point lo,out Point hi);if(max<ro.Threshold)break;
 list.Add(new Hit{X=hi.X,Y=hi.Y,Width=t.Width,Height=t.Height});Cv2.Rectangle(scores,new Rect(hi.X-t.Width/2,hi.Y-t.Height/2,t.Width,t.Height),Scalar.All(0),-1);}
 return list;}
}
public static class Reader {
 static readonly OcrEngine engine=OcrEngine.TryCreateFromLanguage(new Windows.Globalization.Language("zh-Hans-CN"));
 public static async Task<string> Read(Mat crop){
  if(engine==null)throw new Exception("缺少中文 OCR");
  using var scaled=crop.Resize(new Size(),2,2,InterpolationFlags.Cubic);
  using var stream=new InMemoryRandomAccessStream();using var writer=new DataWriter(stream);
  writer.WriteBytes(scaled.ToBytes(".png"));await writer.StoreAsync();writer.DetachStream();stream.Seek(0);
  var decoder=await BitmapDecoder.CreateAsync(stream);using var bmp=await decoder.GetSoftwareBitmapAsync(BitmapPixelFormat.Bgra8,BitmapAlphaMode.Ignore);
  return (await engine.RecognizeAsync(bmp)).Text;
 }
}
