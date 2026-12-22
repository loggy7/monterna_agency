import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { GalleryPhotoRow } from '@/lib/supabase';

export interface GalleryPhoto {
  id: string;
  title: string;
  category: string;
  image: string;
  imagePath: string;
  likes: number;
  featured: boolean;
  firstName?: string;
  lastName?: string;
  displayOrder: number;
}

const getImageExtension = (file: File) => {
  const extensions: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const extension = extensions[file.type];
  if (!extension) {
    throw new Error('Choisissez une image au format JPG, PNG ou WEBP.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('La photo ne doit pas dépasser 5 Mo.');
  }
  return extension;
};

const getImageUrl = (imagePath: string) => {
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  return supabase?.storage.from('gallery-photos').getPublicUrl(imagePath).data.publicUrl || '';
};

const mapGalleryPhoto = (row: GalleryPhotoRow): GalleryPhoto => ({
  id: row.id,
  title: row.title,
  category: row.category,
  image: getImageUrl(row.image_path),
  imagePath: row.image_path,
  likes: row.likes,
  featured: row.featured,
  firstName: row.first_name || '',
  lastName: row.last_name || '',
  displayOrder: row.display_order,
});

const isStoredImage = (imagePath: string) => !/^https?:\/\//i.test(imagePath);

export const useGallery = () => {
  const { toast } = useToast();
  const [galleryPhotos, setGalleryPhotos] = useState<GalleryPhoto[]>([]);
  const [editingPhoto, setEditingPhoto] = useState<GalleryPhoto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshGallery = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      setGalleryPhotos([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const { data, error } = await supabase
      .from('gallery_photos')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      setIsLoading(false);
      toast({
        title: 'Impossible de charger la galerie',
        description: error.message,
        variant: 'destructive',
      });
      return;
    }

    setGalleryPhotos((data || []).map(mapGalleryPhoto));
    setIsLoading(false);
  }, [toast]);

  useEffect(() => {
    void refreshGallery();
  }, [refreshGallery]);

  const addPhoto = async (photoData: Partial<GalleryPhoto>, imageFile: File) => {
    if (!supabase) throw new Error('La base de données en ligne n’est pas configurée.');

    const extension = getImageExtension(imageFile);
    const id = crypto.randomUUID();
    const imagePath = `gallery/${id}.${extension}`;
    const upload = await supabase.storage
      .from('gallery-photos')
      .upload(imagePath, imageFile, { contentType: imageFile.type, upsert: false });
    if (upload.error) throw new Error(upload.error.message);

    const firstName = photoData.firstName?.trim() || '';
    const lastName = photoData.lastName?.trim() || '';
    const title = photoData.title?.trim() || [firstName, lastName].filter(Boolean).join(' ') || 'Nouvelle Photo';
    const displayOrder = Math.max(0, ...galleryPhotos.map((photo) => photo.displayOrder)) + 1;
    const { data, error } = await supabase
      .from('gallery_photos')
      .insert({
        id,
        title,
        category: photoData.category?.trim() || 'General',
        image_path: imagePath,
        likes: 0,
        featured: photoData.featured || false,
        first_name: firstName || null,
        last_name: lastName || null,
        display_order: displayOrder,
      })
      .select()
      .single();

    if (error) {
      const cleanup = await supabase.storage.from('gallery-photos').remove([imagePath]);
      const cleanupMessage = cleanup.error ? ` Nettoyage impossible : ${cleanup.error.message}` : '';
      throw new Error(`${error.message}.${cleanupMessage}`);
    }

    const newPhoto = mapGalleryPhoto(data);
    setGalleryPhotos((current) => [...current, newPhoto]);
    toast({ title: 'Photo ajoutée', description: 'La photo est enregistrée dans la galerie.' });
    return newPhoto;
  };

  const updatePhoto = async (id: string, updates: Partial<GalleryPhoto>, imageFile?: File | null) => {
    if (!supabase) throw new Error('La base de données en ligne n’est pas configurée.');

    const currentPhoto = galleryPhotos.find((photo) => photo.id === id);
    let newImagePath: string | undefined;

    if (imageFile) {
      const extension = getImageExtension(imageFile);
      newImagePath = `gallery/${crypto.randomUUID()}.${extension}`;
      const upload = await supabase.storage
        .from('gallery-photos')
        .upload(newImagePath, imageFile, { contentType: imageFile.type, upsert: false });
      if (upload.error) throw new Error(upload.error.message);
    }

    const { data, error } = await supabase
      .from('gallery_photos')
      .update({
        ...(updates.title !== undefined && { title: updates.title }),
        ...(updates.category !== undefined && { category: updates.category }),
        ...(updates.likes !== undefined && { likes: updates.likes }),
        ...(updates.featured !== undefined && { featured: updates.featured }),
        ...(updates.firstName !== undefined && { first_name: updates.firstName || null }),
        ...(updates.lastName !== undefined && { last_name: updates.lastName || null }),
        ...(newImagePath && { image_path: newImagePath }),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      const cleanup = newImagePath
        ? await supabase.storage.from('gallery-photos').remove([newImagePath])
        : null;
      const cleanupMessage = cleanup?.error ? ` Nettoyage impossible : ${cleanup.error.message}` : '';
      throw new Error(`${error.message}.${cleanupMessage}`);
    }

    const updatedPhoto = mapGalleryPhoto(data);
    setGalleryPhotos((current) => current.map((photo) => photo.id === id ? updatedPhoto : photo));
    setEditingPhoto(null);

    let cleanupError: string | undefined;
    if (newImagePath && currentPhoto && isStoredImage(currentPhoto.imagePath)) {
      const cleanup = await supabase.storage.from('gallery-photos').remove([currentPhoto.imagePath]);
      cleanupError = cleanup.error?.message;
    }

    toast({
      title: cleanupError ? 'Photo modifiée, ancien fichier conservé' : 'Photo modifiée',
      description: cleanupError,
      variant: cleanupError ? 'destructive' : 'default',
    });
  };

  const deletePhoto = async (id: string) => {
    if (!supabase) throw new Error('La base de données en ligne n’est pas configurée.');

    const photoToDelete = galleryPhotos.find((photo) => photo.id === id);
    const { error } = await supabase.from('gallery_photos').delete().eq('id', id);
    if (error) throw new Error(error.message);

    setGalleryPhotos((current) => current.filter((photo) => photo.id !== id));

    let cleanupError: string | undefined;
    if (photoToDelete && isStoredImage(photoToDelete.imagePath)) {
      const cleanup = await supabase.storage.from('gallery-photos').remove([photoToDelete.imagePath]);
      cleanupError = cleanup.error?.message;
    }

    toast({
      title: cleanupError ? 'Photo supprimée, nettoyage incomplet' : 'Photo supprimée',
      description: cleanupError,
      variant: cleanupError ? 'destructive' : 'default',
    });
  };

  const startEditing = (photo: GalleryPhoto) => {
    setEditingPhoto(photo);
  };

  const cancelEditing = () => {
    setEditingPhoto(null);
  };

  const toggleFeatured = async (id: string) => {
    const photo = galleryPhotos.find((item) => item.id === id);
    if (photo) await updatePhoto(id, { featured: !photo.featured });
  };

  return {
    galleryPhotos,
    isLoading,
    editingPhoto,
    addPhoto,
    updatePhoto,
    deletePhoto,
    startEditing,
    cancelEditing,
    toggleFeatured,
  };
};
