#include <bits/stdc++.h>
using namespace std;
int main(){ long long n,k; cin>>n>>k; vector<long long> a(n); for(auto&x:a)cin>>x;
  k%=n; reverse(a.begin(),a.end()); reverse(a.begin(),a.begin()+k); reverse(a.begin()+k,a.end());
  for(int i=0;i<n;i++) cout<<a[i]<<(i+1<n?" ":"\n"); }
