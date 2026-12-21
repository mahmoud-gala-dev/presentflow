using System;
using System.IO;
using System.IO.Pipes;
using System.Text;
class Host {
 static byte[] ReadExact(Stream s,int n){byte[] b=new byte[n];int i=0;while(i<n){int k=s.Read(b,i,n-i);if(k==0)throw new EndOfStreamException();i+=k;}return b;}
 static void Reply(string s){byte[] b=Encoding.UTF8.GetBytes(s);Stream o=Console.OpenStandardOutput();byte[] len=BitConverter.GetBytes(b.Length);o.Write(len,0,4);o.Write(b,0,b.Length);o.Flush();}
 static void Main(){try{Stream input=Console.OpenStandardInput();int n=BitConverter.ToInt32(ReadExact(input,4),0);if(n<1||n>16000)throw new Exception("Invalid length");byte[] msg=ReadExact(input,n);
 using(var pipe=new NamedPipeClientStream(".","presentflow-v1",PipeDirection.InOut)){pipe.Connect(1800);pipe.Write(msg,0,msg.Length);pipe.WriteByte(10);pipe.Flush();using(var reader=new StreamReader(pipe,Encoding.UTF8)){string line=reader.ReadLine();Reply(line??"{\"ok\":false}");}}
 }catch{Reply("{\"ok\":false}");}}
}
