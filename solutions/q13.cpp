#include <bits/stdc++.h>
using namespace std;
int main(){ int n; cin>>n; vector<int> a(n); for(auto&x:a)cin>>x;
  bool ok=true; for(int i=1;i<n&&ok;i++) if(a[(i-1)/2]<a[i]) ok=false;
  cout<<(ok?"true":"false")<<endl; }
