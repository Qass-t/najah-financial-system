import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, User, Mail, Phone, Briefcase, Building, ImagePlus, X, Camera } from "lucide-react";

interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  job_title: string | null;
  department: string | null;
  phone: string | null;
  avatar_url: string | null;
  cover_url: string | null;
}

const Profile = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [fullName, setFullName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [phone, setPhone] = useState("");
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user?.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setProfile(data);
        setFullName(data.full_name || "");
        setJobTitle(data.job_title || "");
        setDepartment(data.department || "");
        setPhone(data.phone || "");
        setCoverUrl((data as Profile).cover_url || null);
        setAvatarUrl(data.avatar_url || null);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast.error("حدث خطأ أثناء جلب البيانات");
    } finally {
      setLoading(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error("يرجى اختيار صورة صالحة");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("حجم الصورة يجب أن يكون أقل من 5 ميجابايت");
      return;
    }

    setUploadingCover(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/cover-${Date.now()}.${fileExt}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('profile-covers')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('profile-covers')
        .getPublicUrl(fileName);

      const newCoverUrl = urlData.publicUrl;

      // Update profile
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ cover_url: newCoverUrl } as any)
        .eq("user_id", user.id);

      if (updateError) throw updateError;

      setCoverUrl(newCoverUrl);
      toast.success("تم رفع صورة الخلفية بنجاح");
    } catch (error) {
      console.error("Error uploading cover:", error);
      toast.error("حدث خطأ أثناء رفع الصورة");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error("يرجى اختيار صورة صالحة");
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error("حجم الصورة يجب أن يكون أقل من 2 ميجابايت");
      return;
    }

    setUploadingAvatar(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/avatar-${Date.now()}.${fileExt}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      const newAvatarUrl = urlData.publicUrl;

      // Update profile
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: newAvatarUrl })
        .eq("user_id", user.id);

      if (updateError) throw updateError;

      setAvatarUrl(newAvatarUrl);
      // Dispatch event to update other components
      window.dispatchEvent(new CustomEvent("profileUpdated"));
      toast.success("تم رفع صورة الملف الشخصي بنجاح");
    } catch (error) {
      console.error("Error uploading avatar:", error);
      toast.error("حدث خطأ أثناء رفع الصورة");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveCover = async () => {
    if (!user) return;

    setUploadingCover(true);

    try {
      // Update profile to remove cover URL
      const { error } = await supabase
        .from("profiles")
        .update({ cover_url: null } as any)
        .eq("user_id", user.id);

      if (error) throw error;

      setCoverUrl(null);
      toast.success("تم إزالة صورة الخلفية");
    } catch (error) {
      console.error("Error removing cover:", error);
      toast.error("حدث خطأ أثناء إزالة الصورة");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          job_title: jobTitle,
          department: department,
          phone: phone,
        })
        .eq("user_id", user?.id);

      if (error) throw error;

      toast.success("تم حفظ البيانات بنجاح");
    } catch (error) {
      console.error("Error saving profile:", error);
      toast.error("حدث خطأ أثناء حفظ البيانات");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
      <main className="flex-1 p-4 md:p-6">
          <div className="max-w-2xl mx-auto">
            <Card className="overflow-hidden">
              {/* Cover Image Section */}
              <div className="relative h-48 bg-gradient-to-r from-primary/20 to-primary/5">
                {coverUrl ? (
                  <img
                    src={coverUrl}
                    alt="صورة الخلفية"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImagePlus className="w-12 h-12 text-muted-foreground/30" />
                  </div>
                )}
                
                {/* Cover Actions */}
                <div className="absolute bottom-3 left-3 flex gap-2">
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => coverInputRef.current?.click()}
                    disabled={uploadingCover}
                    className="shadow-md"
                  >
                    {uploadingCover ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <ImagePlus className="w-4 h-4 ml-1" />
                        {coverUrl ? "تغيير الخلفية" : "إضافة خلفية"}
                      </>
                    )}
                  </Button>
                  {coverUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={handleRemoveCover}
                      disabled={uploadingCover}
                      className="shadow-md"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>

              <CardHeader className="pt-4">
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  الملف الشخصي
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSave} className="space-y-6">
                  <div className="flex items-center justify-center mb-6">
                    <div className="relative group">
                      <div className="w-28 h-28 rounded-full bg-primary/10 flex items-center justify-center border-4 border-background shadow-lg -mt-20 relative z-10 overflow-hidden">
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt="صورة الملف الشخصي"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-12 h-12 text-primary" />
                        )}
                      </div>
                      {/* Avatar upload overlay */}
                      <div 
                        className="absolute inset-0 -mt-20 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-20"
                        onClick={() => avatarInputRef.current?.click()}
                      >
                        {uploadingAvatar ? (
                          <Loader2 className="w-6 h-6 text-white animate-spin" />
                        ) : (
                          <ImagePlus className="w-6 h-6 text-white" />
                        )}
                      </div>
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      البريد الإلكتروني
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={user?.email || ""}
                      disabled
                      className="bg-muted"
                      dir="ltr"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      الاسم الكامل
                    </Label>
                    <Input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="أدخل اسمك الكامل"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="jobTitle" className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4" />
                      المسمى الوظيفي
                    </Label>
                    <Input
                      id="jobTitle"
                      type="text"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="مثال: مدير مالي"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="department" className="flex items-center gap-2">
                      <Building className="w-4 h-4" />
                      القسم
                    </Label>
                    <Input
                      id="department"
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="مثال: الإدارة المالية"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone" className="flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      رقم الهاتف
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="05xxxxxxxx"
                      dir="ltr"
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={saving}>
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "حفظ التغييرات"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </main>
  );
};

export default Profile;
