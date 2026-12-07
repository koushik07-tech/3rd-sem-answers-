#include <bits/stdc++.h>
using namespace std;
int main(){ int T; scanf("%d",&T);
  while(T--){ int n,g; scanf("%d %d",&n,&g);
    unordered_map<long long,int> last; last.reserve(n*2); bool ok=false;
    for(int i=0;i<n;i++){ long long x; scanf("%lld",&x);
      auto it=last.find(x);
      if(it!=last.end() && i-it->second<=g) ok=true;
      last[x]=i; }
    puts(ok?"true":"false"); } }
